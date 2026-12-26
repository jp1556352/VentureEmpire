import { developerLogin, developerLogout } from './developer-auth.js?v=3';
import { subscribeMember, getMemberState, refreshMember } from './js/wix/member-store.js';

const tab = document.createElement('button');
tab.textContent = 'Dev Tools';
tab.style.cssText = 'position:fixed;right:0;top:45%;writing-mode:vertical-rl;background:#a3ff32;color:#111;padding:14px 8px;border-radius:12px 0 0 12px;z-index:1000';
const drawer = document.createElement('dialog');
drawer.setAttribute('aria-label', 'Developer tools');
drawer.style.cssText = 'position:fixed;inset:0 0 0 auto;margin:0;width:min(360px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;box-sizing:border-box;padding:24px;background:#142c26;color:white;overflow:auto';
drawer.innerHTML = `
<style>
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
<details><summary id="dev-count"></summary>
<ul id="dev-packs"></ul>
<p>Free developer access applies to released content. Normal gameplay requirements still apply.</p>
<button id="dev-locations">Open locations</button></details>
<p id="dev-mode"></p>
<a href="?practice=1" id="dev-practice">Open Practice mode</a>
<fieldset id="dev-cash">
<legend>Practice cash</legend>
<label>Amount<select id="dev-amount">
<option value="100000">£100,000</option>
<option value="1000000">£1 million</option>
<option value="10000000">£10 million</option>
<option value="100000000">£100 million</option>
<option value="1000000000">£1 billion</option>
</select></label>
<button id="dev-add">Add test cash</button>
<button id="dev-restore">Restore practice company</button>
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
let request = 0;
let promptLogin = new URLSearchParams(location.search).get('developer') === 'login';
function hideTools() {
    ExpansionAccess.revokeDeveloper();
    tab.remove();
    el('access').hidden = true;
    drawer.close();
}
async function refresh(open = false) {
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
    if (!tab.isConnected) document.body.append(tab);
    el('count').textContent = 'Free expansion access · ' + ExpansionCatalog.packs.length + ' packs';
    el('packs').replaceChildren(...ExpansionCatalog.packs.map(pack => {
        const row = document.createElement('li');
        row.textContent = pack.name;
        return row;
    }));
    el('locations').disabled = !game;
    const practice = PRACTICE && !Multiplayer.active;
    el('practice').hidden = practice;
    el('cash').disabled = !access.test_funds || !practice || !game;
    el('mode').textContent = !access.test_funds ? 'Test funds disabled' :
        !practice ? 'Test funds are limited to solo practice.' :
        !game ? 'Create a practice company first.' : 'Practice balance · ' + moneyFormat.format(game.money);
    if (open && !drawer.open) drawer.showModal();
}
tab.onclick = () => { status.textContent = ''; void refresh(true); };
el('locations').onclick = () => {
    drawer.close();
    navigate('locations');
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
    if (!amount && !confirm('Discard all practice progress since the first cash grant?')) return;
    el('cash').disabled = true;
    try {
        await developerFunds(amount);
        status.textContent = amount ? 'Added ' + moneyFormat.format(amount) : 'Practice company restored.';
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
subscribeMember(memberChanged);
memberChanged(getMemberState());
window.addEventListener('focus', () => { if (drawer.open) return; void refreshMember(); });
