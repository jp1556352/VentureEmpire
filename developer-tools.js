import { developerLogin, developerLogout } from './developer-auth.js?v=3';
import { subscribeMember, getMemberState, refreshMember } from './js/wix/member-store.js';

const nav = document.querySelector('.sidebar nav');
const tab = document.createElement('a');
tab.href = '#dev-tools';
tab.textContent = 'Dev Tools';
const packsTab = document.createElement('a');
packsTab.href = '#dev-expansions';
packsTab.textContent = 'Expansion Packs';
const drawer = document.createElement('dialog');
drawer.setAttribute('aria-label', 'Developer tools');
drawer.style.cssText = 'position:fixed;inset:0 0 0 auto;margin:0 auto 0 0;width:min(410px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;box-sizing:border-box;padding:24px;background:#142c26;color:white;overflow:auto';
drawer.innerHTML = `
<style>
#dev-close {position:sticky;top:0;z-index:1}
#ve-controls {display:grid;gap:16px}
#ve-controls [hidden]{display:none!important}
#ve-controls :is(input,select,button){width:100%;padding:12px;margin:5px 0;box-sizing:border-box}
#ve-controls a{color:#afff70}
</style>
<section id="ve-controls">
<button id="dev-close">Close ×</button>
<form id="dev-login" hidden>
<h2>Developer sign-in</h2>
<p>Use the same email as your signed-in game account.</p>
<label>Email<input type="email" name="email" autocomplete="username" required></label>
<label>Developer password<input type="password" name="password" autocomplete="current-password" required></label>
<button>Sign in</button>
<a href="developer-reset.html">Forgot password?</a>
</form>
<section id="dev-access" hidden>
<h2>Developer tools</h2>
<h3 id="dev-count"></h3>
<ul id="dev-packs"></ul>
<p>Free developer access applies to released content. Normal gameplay requirements still apply.</p>
<button id="dev-locations">Open European markets</button>
<p id="dev-mode"></p>
<a href="?practice=1" id="dev-practice">Open Practice mode</a>
<fieldset id="dev-cash">
<legend>Test cash</legend>
<label>Amount<select id="dev-amount">
<option value="100000">£100,000</option>
<option value="1000000">£1 million</option>
<option value="10000000">£10 million</option>
<option value="100000000">£100 million</option>
<option value="1000000000">£1 billion</option>
</select></label>
<button id="dev-add">Add test cash</button>
<button id="dev-restore">Restore company</button>
<small>Restore undoes all progress since the first grant. The backup expires on reload.</small>
</fieldset>
<button id="dev-out">Sign out of developer tools</button>
</section>
<p role="status" id="dev-status"></p>
</section>`;
document.body.append(drawer);
const el = id => drawer.querySelector('#dev-' + id);
const login = el('login');
const status = el('status');
let blocked = Multiplayer.active || /^#multiplayer(?:\/|$)/.test(location.hash);
let request = 0;
let promptLogin = new URLSearchParams(location.search).get('developer') === 'login';
function hideTools() {
    ExpansionAccess.revokeDeveloper();
    tab.remove();
    packsTab.remove();
    el('access').hidden = true;
    drawer.close();
}
async function refresh(open = false) {
    if (blocked || Multiplayer.active) return;
    const id = ++request;
    const access = await ExpansionAccess.verifyDeveloper().catch(() => null);
    if (id !== request) return;
    if (!access) {
        hideTools();
        if (promptLogin) {
            promptLogin = false;
            login.hidden = false;
            drawer.showModal();
        }
        return;
    }
    promptLogin = false;
    login.hidden = true;
    el('access').hidden = false;
    if (!tab.isConnected) nav.append(tab, packsTab);
    el('count').textContent = 'Expansion Packs · Free access to ' + ExpansionCatalog.packs.length + ' packs';
    el('packs').replaceChildren(...ExpansionCatalog.packs.map(pack => {
        const row = document.createElement('li');
        row.textContent = pack.name + (pack.id === 'europe' ? ' · Unlocked' : ' · Awaiting release');
        return row;
    }));
    el('locations').disabled = !game;
    el('practice').hidden = PRACTICE;
    el('cash').disabled = !access.test_funds || Multiplayer.active || !game;
    el('mode').textContent = !access.test_funds ? 'Test funds disabled' :
        Multiplayer.active ? 'Test cash is unavailable in multiplayer.' :
        !game ? 'Open a solo company first.' :
        (PRACTICE ? 'Practice' : 'Regular · Changes are saved') + ' · ' + moneyFormat.format(game.money);
    if (open && !drawer.open) drawer.showModal();
}
function openSection(event, section) {
    event.preventDefault();
    status.textContent = '';
    void refresh(true).then(() => {
        if (drawer.open) drawer.scrollTop = section === 'count' ? 0 : el(section).offsetTop - 60;
    });
}
tab.onclick = event => openSection(event, 'mode');
packsTab.onclick = event => openSection(event, 'count');
el('locations').onclick = () => {
    drawer.close();
    navigate('locations');
    requestAnimationFrame(() => document.querySelector('.europe-panel')?.scrollIntoView({block:'center'}));
};
el('close').onclick = () => drawer.close();
drawer.onclose = () => login.reset();
login.onsubmit = async event => {
    event.preventDefault();
    const form = new FormData(login);
    login.querySelector('button').disabled = true;
    try {
        await developerLogin(form.get('email'), form.get('password'));
        status.textContent = '';
        await refresh(true);
    } catch (error) { status.textContent = error.message; }
    finally { login.reset(); login.querySelector('button').disabled = false; }
};
el('out').onclick = async () => {
    ++request;
    hideTools();
    await developerLogout();
};
async function grant(amount) {
    if (amount && !PRACTICE && !confirm('Add ' + moneyFormat.format(amount) + ' to this regular company? This changes your saved balance.')) return;
    if (!amount && !confirm('Discard all company progress since the first cash grant?')) return;
    el('cash').disabled = true;
    try {
        await developerFunds(amount);
        status.textContent = amount ? 'Added ' + moneyFormat.format(amount) : 'Company restored.';
    } catch (error) { status.textContent = error.message; }
    finally { await refresh(); }
}
el('add').onclick = () => grant(Number(el('amount').value));
el('restore').onclick = () => grant(0);
function memberChanged(state) {
    ++request;
    hideTools();
    if (!state.loading) void refresh(promptLogin && state.loggedIn);
}
window.addEventListener('ve-multiplayer', event => {
    const next = Multiplayer.active || event.detail;
    if (next === blocked) return;
    blocked = next;
    ++request;
    if (blocked) {
        promptLogin = false;
        hideTools();
        drawer.remove();
    } else {
        document.body.append(drawer);
        memberChanged(getMemberState());
    }
});
if (blocked) drawer.remove();
subscribeMember(memberChanged);
memberChanged(getMemberState());
window.addEventListener('focus', () => { if (blocked || drawer.open) return; void refreshMember(); });
