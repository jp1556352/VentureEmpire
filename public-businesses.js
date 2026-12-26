'use strict';

// The public collection contains a deliberately limited, game-only snapshot.
// Never copy the cloud payload, member details, raw descriptions, or ledger.
const PublicBusinesses = (() => {
    const { weekLabel } = typeof module === 'undefined' ? Simulation : require('./simulation');
    const COLLECTION = 'VenturelyPublicBusinesses';
    const PRIVATE = 'VenturelyBusinessSaves';
    const forbiddenCompanyKeys = new Set([
        'developertest', 'developer_test', 'developer', 'developertools', 'developer_tools',
        'developerpacks', 'developer_packs', 'developeraccess', 'developer_access',
        'developerprivileges', 'developer_privileges', 'developertoken', 'developer_token',
        'masteraccess', 'master_access', 'testfunds', 'test_funds', 'testcash', 'test_cash',
        'testaccess', 'test_access', 'testcompany', 'test_company', 'testmode', 'test_mode',
        'istest', 'is_test', 'isdeveloper', 'is_developer', 'ownedpacks', 'owned_packs',
        'entitlements', 'expansionaccess', 'expansion_access', 'expansionentitlements',
        'expansion_entitlements', 'privileged', 'privileges', 'admin', '__proto__', 'constructor', 'prototype',
        'developermode', 'developer_mode', 'testgrant', 'test_grant', 'testgrants', 'test_grants'
    ]);
    function hasPrivilegedField(value, seen = new WeakSet()) {
        if (!value || typeof value !== 'object') return false;
        if (seen.has(value)) return false;
        seen.add(value);
        if (Array.isArray(value)) return value.some(item => hasPrivilegedField(item, seen));
        return Object.keys(value).some(key =>
            forbiddenCompanyKeys.has(key.toLowerCase()) || hasPrivilegedField(value[key], seen));
    }
    function assertPublishableCompany(company) {
        if (company?.developerTest === true || hasPrivilegedField(company)) {
            throw new Error('Developer test companies cannot be published.');
        }
    }
    const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const str = (value, max=80) => typeof value === 'string' ? value.trim().slice(0,max) : '';
    const num = value => typeof value === 'number' && Number.isFinite(value) ? value : 0;
    const rows = value => Array.isArray(value) ? value : [];
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    const gbp = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:2});
    const integer = new Intl.NumberFormat('en-GB',{maximumFractionDigits:0});
    const cash = n => gbp.format(num(n));
    const count = n => integer.format(Math.max(0,num(n)));
    const urlFor = id => '#public-businesses/' + encodeURIComponent(id);
    async function publicId(privateId) {
        if (!privateId || typeof privateId !== 'string') throw new Error('Save your business online before publishing.');
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('venturely-public-profile-v1:'+privateId)));
        digest[6]=(digest[6]&15)|64; digest[8]=(digest[8]&63)|128;
        const hex=Array.from(digest.slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
        return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
    }
    function combineProducts(list) {
        const groups=new Map();
        const occurrences=new Map();
        for(const p of list) {
            if(!p) continue;
            // Older snapshots omitted IDs. Match repeated names by order within each branch.
            const label=JSON.stringify([str(p.name,50),str(p.category,40)]);
            const branch=JSON.stringify([label,p.location]);
            const index=occurrences.get(branch)||0;
            occurrences.set(branch,index+1);
            const key=p.id??JSON.stringify([label,index]);
            let row=groups.get(key);
            if(!row) {
                row={name:p.name,category:p.category,location:p.location,price:num(p.price),
                    maxPrice:num(p.price),stock:0,unitsSold:0,active:false};
                groups.set(key,row);
            } else row.location='Multiple locations';
            row.price=Math.min(row.price,num(p.price));
            row.maxPrice=Math.max(row.maxPrice,num(p.price));
            row.stock+=num(p.stock);
            row.unitsSold+=num(p.unitsSold);
            row.active ||= !!p.active;
        }
        return [...groups.values()];
    }
    function publicSummary(s) {
        if(!s || s.groupedProducts || !Array.isArray(s.productList)) return s;
        const productList=combineProducts(s.productList.slice(0,200));
        const truncated=num(s.products)>s.productList.length;
        const products=truncated?Math.max(productList.length,...rows(s.locations).slice(0,40).map(l=>num(l?.products))):productList.length;
        return {...s,products,productList,truncated};
    }
    function snapshot(company, simulation) {
        assertPublishableCompany(company);
        const g=simulation.migrate(company);
        if(!g) throw new Error('This business cannot be read.');
        const locations=[{name:g.activeLocation,site:g},...Object.entries(g.otherLocations||{}).map(([name,site])=>({name:site.locationName||name,site}))];
        const sum = read => locations.reduce((total,entry)=>total+num(read(entry.site)),0);
        const products=combineProducts(locations.flatMap(({name,site})=>rows(site.products).map(p=>({
            id:p.id, name:str(p.name,50), category:str(p.category,40), location:str(name,40),
            price:num(p.price), unitsSold:num(p.unitsSold), stock:num(p.stock), active:p.active!==false
        }))));
        return {
            title:str(g.name,40)||'Untitled company',
            summary:{
                version:1, groupedProducts:true, industry:str(g.industry,40), week:num(g.week),
                value:num(simulation.valueOfCompany(g)), cash:num(simulation.totalCash(g)),
                revenue:sum(s=>s.finances?.revenue), expenses:sum(s=>s.finances?.expenses),
                employees:sum(s=>rows(s.employees).length), products:products.length,
                unitsSold:products.reduce((n,p)=>n+p.unitsSold,0),
                locations:locations.map(({name,site})=>({
                    name:str(name,40), employees:rows(site.employees).length, products:rows(site.products).length,
                    revenue:num(site.finances?.revenue), reputation:num(site.reputation)
                })).slice(0,40),
                productList:products.slice(0,200),
                bankrupt:!!g.bankrupt
            },
            publishedAt:new Date()
        };
    }
    function service(api, simulation) {
        function unpack(privateItem) {
            if(typeof privateItem?.payload?.json!=='string') throw new Error('This cloud save cannot be read.');
            return JSON.parse(privateItem.payload.json);
        }
        async function readPrivateLink(item) {
            const id=await publicId(item._id);
            return {id,existing:await api.getItemById(COLLECTION,id)};
        }
        return {
            snapshot:company=>snapshot(company,simulation),
            list:(skip=0)=>api.queryItems(COLLECTION,{limit:24,skip,sort:[{field:'publishedAt',direction:'desc'}]}),
            get:id=>idPattern.test(id)?api.getItemById(COLLECTION,id):Promise.resolve(null),
            async publish(item) {
                const company=unpack(item);
                assertPublishableCompany(company);
                const {id,existing}=await readPrivateLink(item);
                // A retry can restore the private link, never overwrite a published snapshot.
                if(!existing) {
                    const fields=snapshot(company,simulation);
                    // The predefined ID makes simultaneous first publishes create at most one record.
                    const data={...fields,publishedAt:{$date:fields.publishedAt.toISOString()}};
                    const res=await api.wixRequest('/wix-data/v2/items',{body:{dataCollectionId:COLLECTION,dataItem:{id,data}}});
                    if(res?.dataItem?.id!==id && res?.dataItem?.data?._id!==id) throw new Error('Wix did not confirm publication. Check visibility and retry.');
                }
                // The private pointer is for viewing and removing the snapshot. It contains no public data.
                let linked;
                try {
                    linked=await api.patchItemFields(PRIVATE,item._id,{publicBusinessId:id});
                    if(!linked?._id) throw new Error('Wix did not confirm the link.');
                } catch(error) {
                    if(!existing) {
                        try { await api.removeItem(COLLECTION,id); }
                        catch { throw new Error('The public profile may still be visible. Use Make private to remove it.'); }
                    }
                    throw new Error('Could not link the public profile to the private save. '+(error?.message||'Retry.'));
                }
                return {...item,...linked,publicBusinessId:id};
            },
            async unpublish(item) {
                const {id,existing}=await readPrivateLink(item);
                if(existing) await api.removeItem(COLLECTION,id);
                const linked=await api.patchItemFields(PRIVATE,item._id,{publicBusinessId:''});
                if(!linked?._id) throw new Error('The public profile was removed but the visibility setting could not be cleared. Please retry.');
                return {...item,...linked,publicBusinessId:''};
            },
            async sync() { return false; } // Older cloud-save clients may still call this.
        };
    }
    const publicAPI = async () => {
        const [items,client]=await Promise.all([import('./js/wix/items.js'),import('./js/wix/client.js')]);
        return service({...items,...client},Simulation);
    };
    const stat=(label,value)=>'<article class="stat-card"><span>'+escape(label)+'</span><h3>'+escape(value)+'</h3></article>';
    const detail=(label,value)=>'<div><span>'+escape(label)+'</span><strong>'+escape(value)+'</strong></div>';
    const title=(heading)=>'<header class="topbar"><div><h1 tabindex="-1">'+escape(heading)+'</h1></div><a class="secondary-button export-link" href="#sign-in">My Businesses</a></header>';
    const date=value=>{
        const d=new Date(typeof value==='string'?value:'');
        return Number.isFinite(d.getTime())?d.toLocaleString('en-GB'):'Not available';
    };
    function card(item) {
        const s=publicSummary(item.summary)||{};
        if(!idPattern.test(item._id||'')||s.version!==1) return '';
        return '<article class="item-card public-company-card"><div class="item-card-heading"><div><p class="muted">'+escape(str(s.industry))+' · '+weekLabel(s.week)+'</p><h3>'+escape(str(item.title,40)||'Untitled company')+'</h3></div><span class="status status-live">Public</span></div><div class="detail-grid compact-grid">'+detail('Company value',cash(s.value))+detail('Employees',count(s.employees))+detail('Revenue',cash(s.revenue))+detail('Products',count(s.products))+'</div><a class="secondary-button export-link" href="'+urlFor(item._id)+'">View business ↗</a></article>';
    }
    function profile(item) {
        const s=publicSummary(item.summary);
        if(!s||s.version!==1) return title('Business unavailable')+'<p class="muted">This profile cannot be read.</p><a href="#public-businesses">Back to public businesses</a>';
        const locations=rows(s.locations).slice(0,40);
        const products=rows(s.productList).slice(0,200);
        return title(str(item.title,40)||'Public business')+
            '<div class="public-profile-bar"><a class="inline-link" href="#public-businesses">← All public businesses</a><span class="status status-live">Frozen snapshot · Read only</span></div>'+
            '<section class="content-panel"><h2>'+escape(str(s.industry)||'Company overview')+'</h2><p class="muted">'+weekLabel(s.week)+' · '+(s.bankrupt?'Trading ended':'Trading')+' · Snapshot taken '+escape(date(item.publishedAt))+'</p><p class="muted">All figures are simulated. Visitors cannot make decisions or change this business.</p></section>'+
            '<section class="stats public-stats">'+stat('COMPANY VALUE',cash(s.value))+stat('CASH',cash(s.cash))+stat('LIFETIME REVENUE',cash(s.revenue))+stat('NET PROFIT',cash(num(s.revenue)-num(s.expenses)))+'</section>'+
            '<section class="content-panel"><h2>Company overview</h2><div class="detail-grid">'+detail('Employees',count(s.employees))+detail('Products',count(s.products))+detail('Units sold',count(s.unitsSold))+detail('Locations',count(locations.length))+'</div></section>'+
            '<section class="content-panel"><h2>Locations</h2><div class="public-grid">'+(locations.map(l=>'<article class="item-card"><h3>'+escape(str(l?.name)||'Location')+'</h3><div class="detail-grid compact-grid">'+detail('Revenue',cash(l?.revenue))+detail('Employees',count(l?.employees))+detail('Products',count(l?.products))+detail('Reputation',Math.min(100,Math.max(0,num(l?.reputation))).toFixed(1)+'/100')+'</div></article>').join('')||'<p class="muted">No locations to show.</p>')+'</div></section>'+
            '<section class="content-panel"><h2>Products</h2><div class="public-grid">'+(products.map(p=>'<article class="item-card"><div class="item-card-heading"><div><p class="muted">'+escape(str(p?.category))+' · '+escape(str(p?.location))+'</p><h3>'+escape(str(p?.name,50)||'Product')+'</h3></div><span class="status '+(p?.active?'status-live':'status-paused')+'">'+(p?.active?'Active':'Paused')+'</span></div><div class="detail-grid compact-grid">'+detail('Price',cash(p?.price)+(p?.maxPrice>p?.price?' to '+cash(p.maxPrice):''))+detail('Units sold',count(p?.unitsSold))+detail('Stock',count(p?.stock))+'</div></article>').join('')||'<p class="muted">No products launched yet.</p>')+'</div>'+(s.truncated?'<p class="muted">Older snapshot. Some branch totals may be incomplete.</p>':num(s.products)>products.length?'<p class="muted">Showing the first 200 products.</p>':'')+'</section>';
    }
    async function open(root,route,isCurrent,providedAPI) {
        const id=route.startsWith('public-businesses/')?route.slice('public-businesses/'.length):'';
        root.innerHTML=title(id?'Public business':'Public businesses')+'<section class="content-panel"><p class="muted" role="status">Loading public businesses…</p></section>';
        try {
            const api=providedAPI||await publicAPI();
            if(!isCurrent()) return;
            if(id) {
                const item=await api.get(id);
                if(!isCurrent()) return;
                root.innerHTML=item?profile(item):title('Business unavailable')+'<section class="content-panel"><p class="muted">This business is private, removed or does not exist.</p><a class="inline-link" href="#public-businesses">Browse public businesses</a></section>';
                return;
            }
            root.innerHTML=title('Public businesses')+'<section class="content-panel public-directory"><h2>Explore other businesses</h2><p class="muted">Browse game companies that owners have chosen to share. All profiles are read only.</p><div class="public-grid" id="publicDirectory"></div><p id="publicStatus" class="muted" role="status"></p><button type="button" class="secondary-button" id="publicMore" hidden>Load more</button></section>';
            const grid=root.querySelector('#publicDirectory'), status=root.querySelector('#publicStatus'), more=root.querySelector('#publicMore');
            let offset=0;
            async function next() {
                more.disabled=true;status.textContent='Loading…';
                try {
                    const page=await api.list(offset);
                    if(!isCurrent()) return;
                    const items=rows(page.items);
                    for(const item of items) grid.insertAdjacentHTML('beforeend',card(item));
                    offset+=items.length;
                    status.textContent=offset?'': 'No businesses are public yet. Publish one from My Businesses to get started.';
                    more.hidden=!page.hasNext||!items.length;
                } catch(e) { if(isCurrent()) {status.textContent='Could not load public businesses. '+(e?.message||'Try again.'); more.hidden=false; } }
                finally {more.disabled=false;}
            }
            more.onclick=()=>void next();
            await next();
        } catch(e) {
            if(isCurrent()) root.innerHTML=title('Public businesses')+'<section class="content-panel"><p class="muted">Could not load public businesses. '+escape(e?.message||'Try again.')+'</p><a class="inline-link" href="#dashboard">Return to dashboard</a></section>';
        }
    }
    return {service,snapshot,publicId,open,profile,card,urlFor};
})();
if(typeof module!=='undefined') module.exports=PublicBusinesses;
