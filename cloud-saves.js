'use strict';

const CloudSaves = (() => {
    const COLLECTION = 'VenturelyBusinessSaves';
    const ACTIVE_KEY = 'venturelyWixActiveBusiness';
    let controller = null;
    const modules = () => Promise.all([
        import('./js/wix/member-store.js'), import('./js/wix/items.js')
    ]).then(([members, items]) => ({...members, ...items}));

    // The CMS enforces member-author access; no client-side owner field or privileged token.
    function service(api) {
        return {
            async list() {
                const all = [];
                let skip = 0;
                for (;;) {
                    const page = await api.queryItems(COLLECTION, {limit:25, skip, sort:[{field:'savedAt',direction:'desc'}]});
                    all.push(...page.items);
                    if (!page.hasNext || !page.items.length) break;
                    skip += page.items.length;
                }
                return all;
            },
            get: id => api.getItemById(COLLECTION, id),
            fields(company) {
                const json = JSON.stringify(company);
                if (!company || !company.name || !Number.isFinite(Number(company.week))) throw new Error('No valid current business to save.');
                // Keep game state exact rather than interpreting nested Wix field types.
                if (new TextEncoder().encode(json).length > 400000) throw new Error('This company is too large for a cloud save. Your local progress is preserved.');
                return {title:String(company.name),payload:{json},gameWeek:Number(company.week),savedAt:new Date()};
            },
            async create(company) {
                const item = await api.insertItem(COLLECTION, this.fields(company));
                if (!item?._id || !item.savedAt) throw new Error('Wix did not confirm the save.');
                return item;
            },
            async update(active, company) {
                const latest = await this.get(active.id);
                if (!latest || latest.savedAt !== active.stamp) throw new Error('This cloud business changed on another device. Open the latest copy or save your local company as new.');
                const item = await api.patchItemFields(COLLECTION, active.id, this.fields(company));
                if (!item?._id || !item.savedAt) throw new Error('Wix did not confirm the update.');
                return item;
            },
            unpack(item) {
                if (typeof item?.payload?.json !== 'string') throw new Error('This cloud save could not be read.');
                return JSON.parse(item.payload.json);
            }
        };
    }

    function mount(bridge, injected) {
        const {page, link, readLocal, loadLocal, startNew, listBackups, returningFromEmail} = bridge;
        const find = name => page.querySelector('[data-cloud-' + name + ']');
        const status = find('status'), loading = find('loading'), auth = find('auth'), actions = find('actions');
        const list = find('list'), backups = find('backups'), availability = find('availability'), account = find('account');
        const loginForm = find('sign-in'), registerForm = find('register'), verifyForm = find('verify'), approval = find('approval');
        let api, data, member = null, ready = false, busy = false, active = null, dirty = false, pendingNew = false, timer = null;
        let form = 'login', cloudRows = [], blocked = false;
        const setStatus = message => { status.textContent = message; };
        const storeMeta = value => { try { value ? localStorage.setItem(ACTIVE_KEY, JSON.stringify(value)) : localStorage.removeItem(ACTIVE_KEY); } catch {} };
        function setActive(item) {
            active = item ? { id:item._id, stamp:item.savedAt, member:member.id } : null;
            storeMeta(active); blocked = false;
        }
        function restoreActive() {
            try {
                const saved = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null');
                active = saved?.member === member?.id && readLocal() ? saved : null;
            } catch { active = null; }
        }
        function renderForm() {
            loginForm.hidden = form !== 'login';
            registerForm.hidden = form !== 'register';
            verifyForm.hidden = form !== 'verify';
            approval.hidden = form !== 'approval';
        }
        function render() {
            loading.hidden = ready;
            auth.hidden = !ready || Boolean(member);
            actions.hidden = !member;
            const title = page.querySelector('h1');
            title.textContent = member ? 'My Businesses' : 'Your Venturely account';
            link.textContent = member ? 'My Businesses' : 'Sign in / My Businesses';
            if (!page.hidden) document.title = title.textContent + ' | Venturely';
            if (member) {
                account.textContent = 'Signed in as ' + (member.displayName || member.loginEmail || 'your account');
                availability.textContent = active ? (blocked ? 'Cloud autosave paused. Your local progress is safe.' : 'Cloud autosave is on for your current business.') : 'Save the current company to start cloud autosave, or open an existing business.';
            }
            for (const button of page.querySelectorAll('button')) button.disabled = busy || !ready;
            renderForm();
        }
        function card(container, title, info, label, action) {
            const row = document.createElement('article');
            row.className = 'business-save';
            const body = document.createElement('div');
            const h = document.createElement('h3'); h.textContent = title;
            const p = document.createElement('p'); p.className = 'muted'; p.textContent = info;
            body.append(h,p); row.append(body);
            const button = document.createElement('button');
            button.type='button'; button.className='secondary-button'; button.textContent=label;
            button.disabled=busy; button.onclick=action; row.append(button); container.append(row);
        }
        function showRows() {
            list.replaceChildren();
            if (!cloudRows.length) { const p=document.createElement('p'); p.className='muted'; p.textContent='No businesses saved yet.'; list.append(p); }
            for (const item of cloudRows) {
                const current = active?.id === item._id;
                const when = item.savedAt ? new Date(item.savedAt).toLocaleString('en-GB') : '';
                card(list,item.title || 'Untitled company','Week '+(item.gameWeek ?? '—')+(when?' · Saved '+when:'')+(current?' · Current':''),
                    current?'Reload cloud save':'Open business',()=>void run(async()=> {
                        if (dirty && !blocked) await flush();
                        const latest = await data.get(item._id);
                        if (!latest) throw new Error('The business is no longer available.');
                        if (!loadLocal(data.unpack(latest))) throw new Error('Could not switch companies. Your existing local save is preserved.');
                        dirty=false; pendingNew=false; setActive(latest); setStatus('Business opened.'); showRows();
                    }));
            }
        }
        function showBackups() {
            backups.replaceChildren();
            const copies = listBackups();
            if (!copies.length) { const p=document.createElement('p');p.className='muted';p.textContent='No device backups yet.';backups.append(p); }
            for(const copy of copies) card(backups,copy.name || 'Company','Week '+(copy.week ?? '—'),'Restore local copy',()=>void run(async()=>{
                if (dirty && member && !blocked) await flush();
                if (!loadLocal(JSON.parse(copy.raw))) throw new Error('The backup could not be loaded. Your current company is safe.');
                setActive(null); dirty=false; pendingNew=false; setStatus('Local backup restored. Save as new to store it online.');
            }));
        }
        async function refresh() {
            if (!member) return;
            const id=member.id;
            const rows=await data.list();
            if (member?.id!==id) return;
            cloudRows=rows; showRows();
        }
        function schedule() {
            clearTimeout(timer);
            if (!member || blocked || !dirty || busy || (!active && !pendingNew)) return;
            timer=setTimeout(()=>void run(flush),700);
        }
        async function flush() {
            clearTimeout(timer);
            if (!member || (!active && !pendingNew)) return;
            const company=readLocal();
            if (!company) throw new Error('There is no readable local company to save.');
            const id=member.id;
            dirty=false;
            try {
                const item=active ? await data.update(active,company) : await data.create(company);
                if (member?.id!==id) return;
                setActive(item); pendingNew=false; setStatus('Saved online.');
                const index=cloudRows.findIndex(row=>row._id===item._id);
                if(index>=0) cloudRows[index]=item; else cloudRows.unshift(item);
                showRows();
            } catch(error) {
                blocked=true;
                throw error;
            }
        }
        async function run(task) {
            if(busy) return;
            busy=true; render();
            try { await task(); }
            catch(error) { setStatus(error?.message || 'Could not complete the request. Your local progress is preserved.'); }
            finally { busy=false; render(); showBackups(); schedule(); }
        }
        function formResult(result) {
            if (result.state==='SUCCESS') { form='login'; setStatus('Signed in.'); return; }
            if (result.state==='EMAIL_VERIFICATION_REQUIRED') { form='verify'; setStatus('Check your email for the verification code.'); return; }
            if (result.state==='OWNER_APPROVAL_REQUIRED') { form='approval'; setStatus('Account pending approval.'); return; }
            setStatus(result.error || 'That did not work. Check your details and try again.');
        }
        loginForm.onsubmit=e=>{e.preventDefault();void run(async()=>formResult(await api.login(loginForm.elements.email.value.trim(),loginForm.elements.password.value)));};
        registerForm.onsubmit=e=>{e.preventDefault();void run(async()=>formResult(await api.register(registerForm.elements.email.value.trim(),registerForm.elements.password.value)));};
        verifyForm.onsubmit=e=>{e.preventDefault();void run(async()=>formResult(await api.verifyEmail(verifyForm.elements.code.value.trim())));};
        for(const name of ['show-register','show-login']) for(const button of page.querySelectorAll('[data-cloud-'+name+']')) button.onclick=()=>{form=name==='show-register'?'register':'login';setStatus('');render();};
        find('refresh').onclick=()=>void run(refresh);
        find('save').onclick=()=>void run(async()=>{
            if(!readLocal()) throw new Error('Create a company first.');
            if(blocked && active) throw new Error('Open the latest save or use Save current as new to keep your local changes.');
            if(!active) pendingNew=true;
            await flush();
        });
        find('copy').onclick=()=>void run(async()=> {
            if (!readLocal()) throw new Error('Create a company first.');
            const item=await data.create(readLocal()); dirty=false; pendingNew=false;setActive(item);
            cloudRows.unshift(item); showRows(); setStatus('New cloud business saved.');
        });
        find('new').onclick=()=>void run(async()=>{
            if(dirty && !blocked) await flush();
            if(!startNew()) throw new Error('Could not prepare a safe local backup. The current business is unchanged.');
            setActive(null); pendingNew=true;dirty=false;setStatus('Create your company to start saving online.');
        });
        find('sign-out').onclick=()=>void run(async()=>{
            if(dirty && !blocked) await flush();
            await api.logout(location.pathname+'#sign-in');
        });
        controller={
            changed(raw) {
                if(!raw){clearTimeout(timer);dirty=false;pendingNew=false;setActive(null);return;}
                if(member && (active || pendingNew)){dirty=true;schedule();}
            },
            open(){if(ready){showBackups();if(member&&!busy)void run(refresh);}}
        };
        void (async()=> {
            try{
                api=injected || await modules();
                data=service(api);
                const onState=s=>{
                    if(s.loading){ready=false;render();return;}
                    ready=true;
                    const next=s.loggedIn?s.member:null;
                    if(member?.id!==next?.id){
                        clearTimeout(timer);dirty=false;pendingNew=false;blocked=false;cloudRows=[];member=next;
                        if(member){restoreActive();void refresh().catch(e=>setStatus(e.message));}
                        else active=null;
                    }
                    if(s.loggedIn&&!s.member)setStatus('Account profile unavailable. Try signing in again later.');
                    if(s.error)setStatus(s.error);
                    if(returningFromEmail&&!member)setStatus('Old sign-in links are no longer used. Sign in or create your Wix account here.');
                    render();showBackups();
                };
                api.subscribeMember(onState);
                onState(api.getMemberState());
            }catch(e){ready=true;render();auth.hidden=true;setStatus('Online accounts could not load. You can still play using local saves. '+(e?.message||''));showBackups();}
        })();
    }
    return { mount, service, changed:raw=>controller?.changed(raw), open:()=>controller?.open() };
})();
