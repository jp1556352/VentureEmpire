'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const catalog = require('../expansion-catalog.js');
const flush = () => new Promise(resolve => setImmediate(resolve));

function workspace({ authorised = true, practice = false } = {}) {
    let valid = authorised;
    let activeTab = null;
    const listeners = {};
    const nodes = new Map();
    const buttons = [];
    const location = { hostname: 'example.org', search: practice ? '?practice=1' : '', hash: '#dashboard' };
    const nav = { append(tab) { tab.isConnected = true; activeTab = tab; } };
    const main = {
        set innerHTML(html) {
            this.html = html;
            nodes.clear();
            buttons.length = 0;
            for (const match of html.matchAll(/id="([^"]+)"/g)) nodes.set('#'+match[1], {textContent: '', value: '100000'});
            for (const match of html.matchAll(/data-dev-pack="([^"]+)"[^>]*>([^<]+)<\/button>/g)) buttons.push({dataset: {devPack: match[1]}, textContent: match[2]});
        },
        querySelector(id) { return nodes.get(id); },
        querySelectorAll(selector) { return selector === '[data-dev-pack]' ? buttons : []; }
    };
    const member = { loading: false, loggedIn: true, member: {id: 'test'} };
    const api = {
        async getDeveloperPermissions() { return valid ? {master_access: true, test_funds: true} : null; },
        async developerLogin() { if (!valid) throw new Error('Denied'); },
        async developerLogout() { valid = false; }
    };
    const context = vm.createContext({
        ExpansionCatalog: catalog, sim: {expansionRegion: id => catalog.regions.find(r => r.id === id)}, URLSearchParams, AbortSignal, location, main,
        Multiplayer: {active: false}, PRACTICE: practice, game: {money: 50000},
        moneyFormat: new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'}),
        document: { querySelector: () => nav, createElement: () => ({
            dataset: {}, classList: {toggle() {}}, setAttribute() {}, removeAttribute() {},
            remove() { this.isConnected = false; activeTab = null; }
        }) },
        window: {addEventListener: (event, fn) => {listeners[event] = fn;}},
        getMemberState: () => member, subscribeMember() {}, refreshMember() {},
        testAuth: async () => api,
        confirm: () => true,
        async developerFunds(amount) { context.game.money = amount ? context.game.money + amount : 50000; },
        navigate(route) { location.hash = '#' + route; if (route === 'dev-tools') context.window.VentureEmpireDeveloperTools.render(); },
    });
    vm.runInContext(source('expansion-access.js').replace("(() => import('./developer-auth.js?v=3'))", 'testAuth'), context);
    vm.runInContext(source('developer-tools.js').replace(/^import .*;$/m, '').replace("() => import('./developer-auth.js?v=3')", 'testAuth'), context);
    return { context, main, nodes, buttons, location, tab: () => activeTab, listeners };
}

for (const practice of [false, true]) test('full workspace developer controls in ' + (practice ? 'Practice' : 'Regular'), async () => {
    const ui = workspace({practice});
    await flush();
    assert.equal(ui.tab().href, '#dev-tools');
    ui.context.navigate('dev-tools');
    await flush();
    assert.match(ui.main.html, /<h1[^>]*>Dev Tools<\/h1>/);
    assert.equal(ui.buttons.length, 11);
    const europe = () => ui.buttons.find(b => b.dataset.devPack === 'europe');
    assert.equal(europe().textContent, 'Activate');
    europe().onclick();
    await flush();
    assert.equal(europe().textContent, 'Deactivate');
    europe().onclick();
    await flush();
    assert.equal(europe().textContent, 'Activate');
    await ui.nodes.get('#dev-all').onclick();
    assert.equal(ui.buttons.filter(b => b.textContent === 'Deactivate').length, 11);
    await ui.nodes.get('#dev-none').onclick();
    assert.equal(ui.buttons.filter(b => b.textContent === 'Activate').length, 11);
    await ui.nodes.get('#dev-add').onclick();
    assert.equal(ui.context.game.money, 150000);
    await ui.nodes.get('#dev-restore').onclick();
    assert.equal(ui.context.game.money, 50000);
    await ui.nodes.get('#dev-all').onclick();
    ui.location.hash = '#multiplayer';
    ui.listeners['ve-multiplayer']({detail: true});
    assert.equal(ui.tab(), null);
    assert.equal(vm.runInContext('ExpansionAccess.developerPacks().length', ui.context), 0);
});

test('an unauthorised user receives no activation or cash controls', async () => {
    const ui = workspace({authorised: false});
    await flush();
    assert.equal(ui.tab(), null);
    ui.context.navigate('dev-tools');
    await flush();
    assert.equal(ui.buttons.length, 0);
    assert.equal(ui.nodes.has('#dev-cash'), false);
    assert.match(ui.main.html, /Developer sign-in/);
});
