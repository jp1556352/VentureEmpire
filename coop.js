'use strict';
const Multiplayer = (() => {
    const active = new URLSearchParams(location.search).get('coop') === '1';
    const slot = 'veTeamCode';
    let code, rev = 0, busy = false, polling = false;
    const valid = s => /^[0-9a-f]{32}$/.test(s);
    const status = s => { byId('teamStatus').textContent = s; };
    async function rpc(code, expected, payload = null) {
        const response = await fetch('https://vclrpbebqwdogtkhhxzi.supabase.co/rest/v1/rpc/ve_team', {
            method:'POST', headers:{apikey:'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL', 'Content-Type':'application/json'},
            body: JSON.stringify({code,expected,payload}), signal:AbortSignal.timeout(15000)
        });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (!result.rev) throw Error();
        return result;
    }
    function page() {
        if (active) return '<section class="setup-panel"><h1>Shared company</h1><p>Anyone with this code can manage everything and advance the week. Only invite people you trust. Keep the code to rejoin.</p><label>Private team code<input id="teamCode" readonly value="'+code+'" onclick="this.select()"></label><button class="small-button" data-action="match-copy">Copy code</button> <a class="secondary-button" href="#dashboard">Back to company</a></section>';
        if (PRACTICE) return '<a href="?practice=0#multiplayer">Open multiplayer outside practice</a>';
        return `<section class="setup-panel"><h1>Run one company together</h1>
        <p>Share cash, products, staff, locations and the same week. Everyone with the code can make decisions. Only share it with people you trust.</p>
        <details><summary class="small-button">Create shared company</summary>
        <form id="matchHost">
        <p>Start in week 1 with ${cash(sim.STARTING_CAPITAL)}. Your solo company stays separate.</p>
        <label>Company name<input id="teamName" maxlength="37" required placeholder="e.g. Nova"></label>
        <p class="muted">We add -MP automatically. Nova becomes Nova-MP.</p>
        <label>Headquarters<select id="teamCity" required><option value="">Choose a UK city</option>${options(sim.ukCities)}</select></label>
        <label>Industry<select id="industry" required><option value="">Choose an industry</option>${options(industries)}</select></label>
        <p id="industryGuide" class="muted"></p>
        <label>AI difficulty<select id="teamDifficulty">${Object.keys(sim.difficulties).map(d=>'<option'+(d==='Standard'?' selected':'')+'>'+esc(d)+'</option>').join('')}</select></label>
        <label>What will your company do?<textarea id="teamDescription" required maxlength="240"></textarea></label>
        <button class="small-button">Start team</button><p id="errorMessage" role="alert"></p>
        </form></details>
        <h2>Join or return</h2>
        <form id="matchJoin"><label>Private team code<input required id="joinCode" autocomplete="off" maxlength="40"></label>
        <button class="small-button">Join company</button></form>
        <p class="muted">Save your code to return later. Teams expire after 90 days without a save.</p></section>`;
    }
    async function enter(host) {
        if (busy || active || PRACTICE) return;
        busy = true;
        try {
            let company = null;
            if (host) {
                const base = value('teamName').replace(/(?:\s*-mp)+$/i,'').trim();
                const city = value('teamCity'), industry = value('industry');
                const description = value('teamDescription'), difficulty = value('teamDifficulty');
                if (!base || base.length>37) return formError('Enter a company name before -MP.');
                if (!description || !sim.ukCities.includes(city) || !industries.includes(industry) || !Object.hasOwn(sim.difficulties,difficulty))
                    return formError('Complete your company details.');
                company = sim.migrate({name:base+'-MP',industry,description,difficulty,cities:[city],products:[],
                    strategy:{exchangeRates:sim.strategyAPI.rollExchangeRates()}});
                sim.award(company);
            }
            const key = host ? crypto.randomUUID().replaceAll('-','') : value('joinCode').toLowerCase();
            if (!valid(key)) return message('notice','Enter the full 32 character team code.','error');
            main.inert = true;
            message('notice','Connecting to your team…');
            sessionStorage.setItem(slot,key);
            await rpc(key,host?0:-1,company);
            location.assign('?coop=1#dashboard');
        } catch {
            message('notice',host?'Could not create the team. Check your connection and browser storage.':'Could not join. Check the code and connection.','error');
        } finally { main.inert = busy = false; }
    }
    function action(el) {
        if (el.dataset.action==='match-copy') {
            byId('teamCode').select();
            navigator.clipboard?.writeText(code).then(()=>message('notice','Code copied.')).catch(()=>message('notice','Copy the selected code manually.'));
        }
    }
    function apply(result, notice) {
        const next = sim.migrate(result.company);
        if (!next) throw Error();
        game = next;
        message('saveWarning','');
        rev = result.rev;
        show(location.hash.slice(1),notice);
    }
    async function poll() {
        if (busy || polling || (rev && document.hidden)) return;
        polling = true;
        const before = rev;
        try {
            const result = await rpc(code,rev || -1);
            if (busy || before !== rev) return;
            if (result.company) {
                if (rev && (dialog.open || document.activeElement?.matches('input,textarea,select'))) {
                    status('Team updated · finish editing to refresh');
                    return;
                }
                apply(result,rev?'A teammate updated the company.':'');
            }
            status('Team synced');
        } catch {
            if (!busy && before === rev) status('Unable to sync · retrying');
        } finally { polling = false; }
    }
    async function write() {
        busy = main.inert = true;
        status('Saving team changes…');
        try {
            const result = await rpc(code,rev,game);
            if (result.company) apply(result,'A teammate saved first. Your action was not applied. Review their changes and try again.');
            else rev = result.rev;
            status('Team synced');
        } catch {
            status('Save unconfirmed · reconnecting');
            message('saveWarning','Check the latest team progress before retrying.','error');
            rev = 0;
            game = null;
            main.textContent = 'Reconnecting…';
        } finally { main.inert = busy = false; }
    }
    function start() {
        byId('mode').innerHTML = '<div class="mode-bar"><span id="teamStatus" role="status">Connecting…</span><a href="#multiplayer">Team code</a><a href="?practice=0#multiplayer">Leave team</a></div>';
        try { code = sessionStorage.getItem(slot); } catch {}
        if (!valid(code)) return location.replace('?practice=0#multiplayer');
        window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=true;}});
        poll();
        setInterval(poll,4000);
    }
    return {active,start,page,action,submit:form=>enter(form==='matchHost'),leave(){},guide(){},
        save(clear){if(clear || busy || !rev) return false; write();return true;}};
})();