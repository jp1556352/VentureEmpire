'use strict';
const Multiplayer = (() => {
 const active=new URLSearchParams(location.search).get('coop')==='1';
 const slot='veTeamRoom',legacy='veTeamCode';
 let room, rev=0, busy=false, polling=false, memberReady=false, loadingLobby=false, roster=[],requests=[],inviteCode=null,me=null;
 const valid=s=>/^[0-9a-f]{32}$/.test(s||'');
 const uuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s||'');
 const status=s=>{const e=byId('teamStatus');if(e)e.textContent=s;};
 async function rpc(action,extra={}) {
  const api=await import('./js/wix/client.js');
  if(api.loadTokens()?.role!=='member')throw Object.assign(new Error('Sign in to VentureEmpire first.'),{status:401});
  const token=await api.accessToken();
  if(api.loadTokens()?.role!=='member')throw Object.assign(new Error('Sign in to VentureEmpire first.'),{status:401});
  const response=await fetch('https://vclrpbebqwdogtkhhxzi.supabase.co/functions/v1/ve-team-account',{
   method:'POST',headers:{apikey:'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL','Content-Type':'application/json','x-wix-token':token},
   body:JSON.stringify({action,...extra}),signal:AbortSignal.timeout(35000)});
  const result=await response.json();
  if(!response.ok||result.error)throw Object.assign(new Error(result.error||'Team service unavailable.'),{status:response.status});
  return result;
 }
 function openTeam(id) {
  if(!uuid(id))return;
  sessionStorage.setItem(slot,id);
  sessionStorage.removeItem(legacy);
  location.assign('?coop=1#dashboard');
 }
 function lobbyContent(teams) {
  return `<h2>My multiplayer companies</h2>
  ${teams.length?teams.map(t=>`<div class="business-save"><div><h3>${esc(t.name||'Shared company')}</h3><p class="muted">${t.approved?'Member':'Awaiting approval from all team members'}</p></div>${t.approved?`<button type="button" class="small-button" data-action="match-open" data-room="${esc(t.id)}">Open company</button>`:''}</div>`).join(''):'<p class="muted">No multiplayer companies yet.</p>'}
  <button type="button" class="secondary-button small-button" data-action="match-refresh">Refresh teams</button>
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
        <form id="matchJoin"><label>Private team code<input required id="joinCode" autocomplete="off" maxlength="40" value="${esc(valid(sessionStorage.getItem(legacy))?sessionStorage.getItem(legacy):'')}"></label>
        <button class="small-button">Join company</button></form>

 <p class="muted">New members must sign in and receive approval from every existing member. Your companies are saved to your account.</p>`;
 }
 async function loadLobby() {
  if(loadingLobby||!byId('teamLobbyData'))return;
  loadingLobby=true;
  const container=byId('teamLobbyData');
  try {
   const data=await rpc('list');
   if(!container.isConnected)return;
   memberReady=true;
   container.innerHTML=lobbyContent(Array.isArray(data.teams)?data.teams:[]);
  }catch(e){
   memberReady=false;
   if(!container.isConnected)return;
   container.innerHTML=e.status===401?'<p>Sign in to your VentureEmpire account to create or join a multiplayer company.</p><a class="secondary-button" href="#sign-in">Sign in / My Businesses</a>':'<p role="alert">Could not load your teams. Check your connection and try again.</p><button type="button" data-action="match-refresh">Retry</button>';
  }finally{loadingLobby=false;if(container!==byId('teamLobbyData')&&byId('teamLobbyData'))void loadLobby();}
 }
 function teamMembers() {
  return `<h2>Team members (${roster.length})</h2><div class="business-saves">${roster.map(m=>`<div class="business-save"><div><h3>${esc(m.name)}${m.id===me?' (you)':''}</h3><p class="muted">Member · joined ${esc(new Date(m.joinedAt).toLocaleDateString('en-GB'))}</p></div></div>`).join('')}</div>
  <h2>Join requests (${requests.length})</h2>${requests.length?requests.map(m=>`<div class="business-save"><div><h3>${esc(m.name)}</h3><p class="muted">${m.voted?'You approved · awaiting other members':'Approval needed from all members'}</p></div><div class="button-row"><button type="button" class="small-button" data-action="match-approve" data-member="${esc(m.id)}" ${m.voted?'disabled':''}>Approve</button><button type="button" class="secondary-button" data-action="match-reject" data-member="${esc(m.id)}">Decline</button></div></div>`).join(''):'<p class="muted">No pending requests.</p>'}`;
 }
 function page(){
  if(active)return `<section class="setup-panel"><h1>Shared company</h1><p>All approved members can manage the company. Share the invite code only with people you trust.</p>${inviteCode?`<label>Team invite code<input id="teamCode" readonly value="${esc(inviteCode)}"></label><button class="small-button" data-action="match-copy">Copy code</button>`:'<p>Invite code unavailable.</p>'} <a class="secondary-button" href="#dashboard">Back to company</a><div id="teamRoster">${teamMembers()}</div></section>`;
  if(PRACTICE)return '<section class="setup-panel"><h1>Multiplayer</h1><a href="?practice=0#multiplayer">Open multiplayer outside practice</a></section>';
  queueMicrotask(loadLobby);
  return '<section class="setup-panel"><h1>Run one company together</h1><p>Share cash, products, staff, locations and the same week with approved teammates.</p><div id="teamLobbyData" aria-live="polite"><p>Checking your account…</p></div></section>';
 }
 async function enter(host){
  if(busy||active||PRACTICE||!memberReady)return;
  busy=true;
  try{
   let company=null;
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

   const code=host?crypto.randomUUID().replaceAll('-',''):value('joinCode').toLowerCase();
   if(!valid(code))return message('notice','Enter the full 32 character team code.','error');
   main.inert=true;
   message('notice','Connecting to your team…');
   const result=await rpc(host?'create':'join',{code,company});
   if(result.approved)openTeam(result.id);
   else {message('notice','Join request sent. All existing members must approve it.');await loadLobby();}
  }catch(e){message('notice',e.message||'Could not connect.','error');if(e.status===401)void loadLobby();}
  finally{main.inert=busy=false;}
 }
 function updateMembers(result){
  roster=result.members||[];requests=result.pending||[];inviteCode=result.inviteCode;me=result.me;
  const el=byId('teamRoster');
  if(el&&!el.contains(document.activeElement))el.innerHTML=teamMembers();
 }
 async function action(el){
  const action=el.dataset.action;
  if(action==='match-refresh'){void loadLobby();return;}
  if(action==='match-open'){if(memberReady)openTeam(el.dataset.room);return;}
  if(action==='match-copy'){
   const field=byId('teamCode');if(!field)return;
   try{await navigator.clipboard.writeText(field.value);message('notice','Code copied.');}catch{field.select();message('notice','Copy the selected code manually.');}
   return;
  }
  if(['match-approve','match-reject'].includes(action)&&active&&!busy&&uuid(el.dataset.member)){
   busy=main.inert=true;
   try{const result=await rpc(action==='match-approve'?'approve':'reject',{room,expected:rev,candidate:el.dataset.member});updateMembers(result);if(byId('teamRoster'))byId('teamRoster').innerHTML=teamMembers();message('notice','Join request updated.');}
   catch(e){message('notice',e.message,'error');}
   finally{main.inert=busy=false;}
  }
 }
 function apply(result,notice){
  const next=sim.migrate(result.company);if(!next)throw Error('Invalid company');
  game=next;rev=result.rev;message('saveWarning','');show(location.hash.slice(1),notice);
 }
 function exit(messageText){
  game=null;rev=0;main.inert=true;main.textContent=messageText;
  location.replace('?practice=0#multiplayer');
 }
 async function poll(){
  if(busy||polling||(rev&&document.hidden))return;
  polling=true;const before=rev;
  try{
   const result=await rpc('fetch',{room,expected:rev||-1});
   if(busy||before!==rev)return;
   updateMembers(result);
   if(result.company){
    if(rev&&(dialog.open||document.activeElement?.matches('input,textarea,select'))){status('Team updated · finish editing to refresh');return;}
    apply(result,rev?'A teammate updated the company.':'');
   }
   status('Team synced');main.inert=false;
  }catch(e){
   if(e.status===401||e.status===403){exit('Your multiplayer session needs approval or sign-in.');return;}
   if(!busy&&before===rev)status('Unable to sync · retrying');
  }finally{polling=false;}
 }
 async function write(){
  busy=main.inert=true;status('Saving team changes…');
  try{
   const result=await rpc('save',{room,expected:rev,company:game});
   updateMembers(result);
   if(result.company)apply(result,'A teammate saved first. Your action was not applied. Review their changes and try again.');
   else rev=result.rev;
   status('Team synced');
  }catch(e){
   if(e.status===401||e.status===403){exit('Sign in to continue playing.');return;}
   status('Save unconfirmed · reconnecting');message('saveWarning','Check the latest team progress before retrying.','error');rev=0;game=null;main.textContent='Reconnecting…';
  }finally{main.inert=busy=false;}
 }
 async function start(){
  byId('mode').innerHTML='<div class="mode-bar"><span id="teamStatus" role="status">Connecting…</span><a href="#multiplayer">Team members</a><a href="?practice=0#multiplayer">Back to multiplayer lobby</a></div>';
  main.inert=true;
  try{
   room=sessionStorage.getItem(slot);
   if(!uuid(room)){
    const code=sessionStorage.getItem(legacy);
    if(!valid(code))return exit('Open a team from the multiplayer lobby.');
    const result=await rpc('join',{code});
    if(!result.approved)return exit('Team membership is awaiting approval.');
    room=result.id;sessionStorage.setItem(slot,room);sessionStorage.removeItem(legacy);
   }
   window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=true;}});
   window.addEventListener('storage',e=>{if(e.key==='wix-visitor-7a91fed0-08bf-4a27-be69-041817c0d435'){try{if(JSON.parse(e.newValue||'null')?.role!=='member')exit('Signed out.');}catch{exit('Signed out.');}}});
   await poll();setInterval(poll,4000);
  }catch(e){exit(e.message||'Unable to connect.');}
 }
 return {active,start,page,action,submit:form=>enter(form==='matchHost'),leave(){},guide(){},save(clear){if(clear||busy||!rev)return false;write();return true;}};
})();
