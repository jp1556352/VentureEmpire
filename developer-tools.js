import { subscribeMember, getMemberState, refreshMember } from './js/wix/member-store.js';

const nav = document.querySelector('.sidebar nav');
const tab = document.createElement('a');
tab.href = '#dev-tools';
tab.dataset.page = 'dev-tools';
tab.textContent = 'Dev Tools';
const auth = () => import('./developer-auth.js?v=3');
const onPage = () => location.hash === '#dev-tools';
const blocked = () => Multiplayer.active || /^#multiplayer(?:\/|$)/.test(location.hash);
const packs = ExpansionCatalog.packs;
let permission = null;
let generation = 0;
let busy = false;
let notice = '';
let memberId = null;

function setTab(visible) {
    if (visible && !blocked()) {
        if (!tab.isConnected) nav.append(tab);
        tab.classList.toggle('active', onPage());
        if (onPage()) tab.setAttribute('aria-current', 'page');
        else tab.removeAttribute('aria-current');
    } else tab.remove();
}

function paint() {
    if (!onPage() || blocked()) return;
    const heading = '<header class="topbar"><div><p class="eyebrow">DEVELOPER WORKSPACE</p><h1 tabindex="-1">Dev Tools</h1></div></header>';
    if (!permission) {
        main.innerHTML = heading + '<section class="content-panel"><h2>Developer sign-in</h2>' +
            (busy ? '<p role="status">Checking developer access…</p>' :
            !getMemberState().loggedIn ? '<p>Sign in to your matching game account first.</p><a class="secondary-button" href="#sign-in">My Businesses</a>' :
            '<form id="dev-login"><p>Use the same email as your signed-in game account.</p><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Developer password<input type="password" name="password" autocomplete="current-password" required></label><button type="submit">Sign in</button> <a href="developer-reset.html">Forgot password?</a></form>') +
            '<p role="status" id="dev-status"></p></section>';
        main.querySelector('#dev-status').textContent = notice;
        const form = main.querySelector('#dev-login');
        if (form) form.onsubmit = async event => {
            event.preventDefault();
            event.stopPropagation();
            const values = new FormData(form);
            await run(async () => {
                const { developerLogin } = await auth();
                await developerLogin(values.get('email'), values.get('password'));
                permission = await ExpansionAccess.verifyDeveloper();
                if (!permission) throw new Error('Developer access denied.');
                return 'Developer sign-in successful.';
            });
        };
        return;
    }
    const active = new Set(ExpansionAccess.developerPacks());
    const disabled = busy ? ' disabled' : '';
    const cashDisabled = busy || !permission.test_funds || !game ? ' disabled' : '';
    main.innerHTML = heading + `
        <section class="content-panel dev-page">
            <div class="item-card-heading"><div><h2>Expansion Packs</h2><p class="muted">${active.size} of ${packs.length} developer activations. Test access only; ownership is unchanged.</p></div>
            <div class="dev-actions"><button type="button" id="dev-all"${busy || active.size === packs.length ? ' disabled' : ''}>Activate all</button>
            <button type="button" class="secondary-button" id="dev-none"${busy || !active.size ? ' disabled' : ''}>Deactivate all</button></div></div>
            <div class="dev-pack-list">${packs.map(pack => `<div class="dev-pack-row">
                <div><strong>${pack.name}</strong><p class="muted">${sim.expansionRegion(pack.id) ? 'Playable in this build · normal requirements apply' : 'Gameplay not integrated in this build'}${active.has(pack.id) ? ' · Test access active' : ''}</p></div>
                <button type="button" class="${active.has(pack.id) ? 'secondary-button' : ''}" data-dev-pack="${pack.id}" aria-label="${active.has(pack.id) ? 'Deactivate' : 'Activate'} ${pack.name}"${disabled}>${active.has(pack.id) ? 'Deactivate' : 'Activate'}</button>
            </div>`).join('')}</div>
            <p class="muted">Activations are temporary for this page session. Packs without integrated gameplay can be selected for testing but do not add features yet.</p>
            <button type="button" class="secondary-button" id="dev-locations"${!game || busy ? ' disabled' : ''}>Open expansion markets</button>
        </section>
        <section class="content-panel dev-page" id="dev-cash">
            <h2>Test cash</h2><p class="muted">${!permission.test_funds ? 'Test funds are not authorised for this account.' : !game ? 'Open a solo company first.' : (PRACTICE ? 'Practice' : 'Regular · Changes are saved') + ' · ' + moneyFormat.format(game.money)}</p>
            <div class="dev-actions"><label>Amount<select id="dev-amount"${cashDisabled}><option value="100000">£100,000</option><option value="1000000">£1 million</option><option value="10000000">£10 million</option><option value="100000000">£100 million</option><option value="1000000000">£1 billion</option></select></label>
            <button type="button" id="dev-add"${cashDisabled}>Add test cash</button><button type="button" class="secondary-button" id="dev-restore"${cashDisabled}>Restore company</button></div>
            <p class="muted">Restore discards progress since the first test grant. The backup expires on reload.</p>
            ${PRACTICE ? '<a href="?practice=0#dev-tools">Open Regular mode</a>' : '<a href="?practice=1#dev-tools">Open Practice mode</a>'}
        </section>
        <section class="content-panel dev-page"><p role="status" id="dev-status"></p><button type="button" class="secondary-button" id="dev-out"${disabled}>Sign out of developer tools</button></section>`;
    const el = id => main.querySelector('#dev-' + id);
    el('status').textContent = notice;
    for (const button of main.querySelectorAll('[data-dev-pack]')) button.onclick = () => {
        const id = button.dataset.devPack;
        const chosen = new Set(ExpansionAccess.developerPacks());
        if (chosen.has(id)) chosen.delete(id); else chosen.add(id);
        void change([...chosen]);
    };
    el('all').onclick = () => change(packs.map(pack => pack.id));
    el('none').onclick = () => change([]);
    el('locations').onclick = () => {
        navigate('locations');
        requestAnimationFrame(() => document.querySelector('.continent-panel')?.scrollIntoView({block:'center'}));
    };
    el('add').onclick = () => grant(Number(el('amount').value));
    el('restore').onclick = () => grant(0);
    el('out').onclick = () => run(async () => {
        invalidate();
        const { developerLogout } = await auth();
        await developerLogout();
        return 'Developer tools signed out.';
    });
}
function invalidate() {
    ++generation;
    permission = null;
    ExpansionAccess.revokeDeveloper();
    setTab(false);
}
async function refresh() {
    if (blocked()) { invalidate(); return; }
    const version = ++generation;
    try {
        const access = await ExpansionAccess.verifyDeveloper();
        if (version !== generation || blocked()) return;
        permission = access;
        setTab(Boolean(permission));
    } catch (error) {
        if (version !== generation) return;
        permission = null;
        setTab(false);
        notice = 'Developer verification failed. Try again.';
    }
    finally { if (version === generation) { busy = false; paint(); } }
}
async function run(action) {
    if (busy || blocked() || !onPage()) return;
    ++generation; // Ignore any older background verification while an action runs.
    busy = true;
    notice = '';
    paint();
    try { notice = await action() || ''; }
    catch (error) {
        notice = error?.message || 'Developer operation failed.';
        if (!ExpansionAccess.snapshot().developer.length) permission = await ExpansionAccess.verifyDeveloper().catch(() => null);
    }
    finally {
        busy = false;
        if (blocked()) invalidate();
        setTab(Boolean(permission));
        paint();
    }
}
function change(ids) {
    return run(async () => {
        await ExpansionAccess.setDeveloperPacks(ids);
        return 'Developer expansion access updated.';
    });
}
function grant(amount) {
    if (amount && !PRACTICE && !confirm('Add ' + moneyFormat.format(amount) + ' to this regular company? This changes your saved balance.')) return;
    if (!amount && !confirm('Discard all company progress since the first cash grant?')) return;
    return run(async () => {
        await developerFunds(amount);
        navigate('dev-tools');
        return amount ? 'Added ' + moneyFormat.format(amount) : 'Company restored.';
    });
}
function memberChanged(state) {
    if (blocked()) { invalidate(); return; }
    if (state.loading) return;
    const next = state.loggedIn ? state.member?.id : null;
    if (next !== memberId || !next) {
        memberId = next;
        invalidate();
    }
    if (next) void refresh();
    else paint();
}
window.VentureEmpireDeveloperTools = { render() {
    paint();
    if (!busy) void refresh();
}};
window.addEventListener('ve-multiplayer', event => {
    if (event.detail || blocked()) { invalidate(); return; }
    if (!permission && getMemberState().loggedIn && !busy) void refresh();
});
window.addEventListener('focus', () => { if (!blocked() && !busy) void refreshMember(); });
subscribeMember(memberChanged);
memberChanged(getMemberState());
if (onPage()) window.VentureEmpireDeveloperTools.render();
