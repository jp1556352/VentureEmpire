'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const catalog = require('../expansion-catalog.js');
const sim = require('../simulation.js');
const source = fs.readFileSync(path.join(__dirname, '..', 'expansion-access.js'), 'utf8');

function accessFor(hostname, search) {
    const context = vm.createContext({ location: { hostname, search }, URLSearchParams, AbortSignal });
    vm.runInContext(source + ';globalThis.accessForTest=ExpansionAccess;', context);
    return context.accessForTest;
}

test('the shared catalog gives all planned packs stable IDs and Europe ten unique city markets', () => {
    assert.equal(catalog.packs.length, 11);
    assert.equal(new Set(catalog.packs.map(pack => pack.id)).size, 11);
    const continentalPrices = {europe:199, asia:398, 'north-america':358, 'south-america':239, africa:318, oceania:259, antarctica:239};
    for (const [id, price] of Object.entries(continentalPrices)) {
        const pack = catalog.packs.find(pack => pack.id === id);
        const region = catalog.regions.find(region => region.id === id);
        assert.equal(pack.priceMinor, price);
        assert.equal(price, Math.round(region.cities.length * 199 / 10));
    }
    assert.equal(catalog.packs.find(pack => pack.id === 'corporate-empire').priceMinor, 1000);
    assert.equal(catalog.antarctica.length, 12);
    assert.equal(catalog.careers.length, 200);
    assert.deepEqual(catalog.europe.map(city => city.name), [
        'Paris', 'Berlin', 'Madrid', 'Rome', 'Amsterdam', 'Brussels', 'Zurich', 'Vienna', 'Lisbon', 'Stockholm'
    ]);
    assert.equal(new Set(catalog.europe.map(city => city.id)).size, 10);
    assert.equal(new Set(catalog.europe.map(city => city.locationId)).size, 10);
    assert.deepEqual([...new Set(catalog.europe.filter(city => city.currency === 'EUR').map(city => city.currency))], ['EUR']);
});

test('CHF and SEK exchange quotes stay in the configured fictional bounds', () => {
    for (let i = 0; i <= 100; i++) {
        const rates = sim.strategyAPI.rollExchangeRates(() => i / 101);
        assert.ok(rates.CHF >= 0.70 && rates.CHF <= 1.40);
        assert.ok(rates.SEK >= 0.05 && rates.SEK <= 0.15);
    }
});

test('temporary Europe test access is restricted to localhost and never becomes ownership', async () => {
    const local = accessFor('localhost', '?ve-test-expansion=europe');
    const result = await local.check();
    assert.equal(local.has('europe'), true);
    assert.deepEqual(Array.from(result.owned), []);
    assert.deepEqual(Array.from(result.test), ['europe']);

    const remote = accessFor('jp1556352.github.io', '?ve-test-expansion=europe');
    const remoteResult = await remote.check();
    assert.equal(remote.has('europe'), false);
    assert.deepEqual(Array.from(remoteResult.test), []);
});

test('permanent access is accepted only from the verified member endpoint response', async () => {
    const api = {
        loadTokens: () => ({ role: 'member' }),
        accessToken: async () => 'member-token'
    };
    const calls = [];
    const access = accessFor('example.org', '').create({
        getLocation: () => ({ hostname: 'example.org', search: '' }),
        loadClient: async () => api,
        fetcher: async (url, options) => {
            calls.push({ url, options });
            return { ok: true, json: async () => ({ owned: ['europe'], test: [] }) };
        }
    });
    await access.check();
    assert.equal(access.has('europe'), true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.headers['x-wix-token'], 'member-token');

    let requests = 0;
    const visitor = accessFor('example.org', '').create({
        getLocation: () => ({ hostname: 'example.org', search: '' }),
        loadClient: async () => ({ loadTokens: () => ({ role: 'visitor' }) }),
        fetcher: async () => { requests++; return { ok: true, json: async () => ({ owned: ['europe'] }) }; }
    });
    await visitor.check();
    assert.equal(visitor.has('europe'), false);
    assert.equal(requests, 0);
});

test('the expansion access migration keeps ownership private and separates expiring test grants', () => {
    const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations',
        '20261224010000_ventureempire_expansion_access.sql'), 'utf8');
    assert.match(migration, /create table if not exists ve_private\.expansion_ownerships/);
    assert.match(migration, /create table if not exists ve_private\.expansion_test_grants/);
    assert.match(migration, /expires_at > now\(\)/);
    assert.match(migration, /revoke all on function public\.ve_expansion_access[\s\S]*from public, anon, authenticated/);
    assert.match(migration, /grant execute on function public\.ve_expansion_access[\s\S]*to service_role/);
});


test('authorised developers can toggle any pack without changing verified ownership', async () => {
    let permission = {master_access: true, test_funds: true};
    let coOp = false;
    const access = accessFor('example.org', '').create({
        getLocation: () => ({hostname: 'example.org', search: ''}),
        getCatalog: () => catalog.packs,
        isMultiplayer: () => coOp,
        loadDeveloper: async () => ({getDeveloperPermissions: async () => permission}),
        loadClient: async () => ({loadTokens: () => ({role: 'member'}), accessToken: async () => 'token'}),
        fetcher: async () => ({ok: true, json: async () => ({owned: ['europe'], test: ['asia']})})
    });
    await access.check();
    await access.verifyDeveloper();
    assert.equal(access.developerPacks().length, 0);
    await access.setDeveloperPacks(['careers']);
    assert.equal(access.has('careers'), true);
    assert.equal(access.has('europe'), true);
    await access.setDeveloperPacks(catalog.packs.map(pack => pack.id));
    assert.equal(access.developerPacks().length, 11);
    await access.setDeveloperPacks([]);
    assert.equal(access.has('careers'), false);
    assert.equal(access.has('europe'), true);
    assert.equal(access.has('asia'), true);
    await assert.rejects(access.setDeveloperPacks(['unknown']), /Unknown expansion/);
    await access.setDeveloperPacks(['careers']);
    coOp = true;
    assert.equal(access.has('careers'), false);
    assert.equal(access.has('asia'), false);
    assert.equal(access.has('europe'), true);
    await assert.rejects(access.setDeveloperPacks(['careers']), /access denied/);
    coOp = false;
    permission = null;
    await assert.rejects(access.setDeveloperPacks(['careers']), /access denied/);
    assert.equal(access.developerPacks().length, 0);
    assert.equal(access.has('europe'), true);
});

test('dedicated public store lists all catalogue packs and disables every purchase control', () => {
    const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const html = fs.readFileSync(path.join(__dirname, '..', 'expansions.html'), 'utf8');
    const catalog = require('../expansion-catalog');
    assert.match(index, /href="expansions.html" id="expansionCatalogueNav" target="_blank" rel="noopener"/);
    assert.match(html, /<h1>Expansion Store<\/h1>/);
    const cards = [...html.matchAll(/<article class="pack-card" data-pack-id="([^"]+)">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length, catalog.packs.length);
    assert.equal(new Set(cards.map(card=>card[1])).size, 11);
    for (const pack of catalog.packs) {
        const match = cards.find(card=>card[1]===pack.id);
        assert.ok(match, 'Missing ' + pack.id);
        assert.ok(match[2].includes('<h3>'+pack.name+'</h3>'));
        assert.ok(match[2].includes('£'+(pack.priceMinor/100).toFixed(2)));
        assert.match(match[2], /<button\b[^>]*\bdisabled\b[^>]*>Coming Soon<\/button>/);
        const region = catalog.regions.find(region=>region.id===pack.id);
        if(region) for(const city of region.cities) assert.ok(match[2].includes(city.name),'Missing '+city.name);
    }
    assert.equal([...html.matchAll(/<button\b/g)].length,20);
    assert.doesNotMatch(html, /<form\b|onclick\s*=|expansion-checkout\.js|developer-tools\.js|<button\b(?![^>]*\bdisabled\b)/);
});

test('V-Money previews range from £15,000 to £5 million with approved prices and disabled purchases', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'expansions.html'), 'utf8');
    assert.match(html, /<section[^>]*id="v-money"[^>]*>/);
    const cards = [...html.matchAll(/<article class="pack-card" data-v-money-bundle="([^"]+)">([\s\S]*?)<\/article>/g)];
    const amounts = [15000,25000,50000,100000,250000,500000,1000000,2500000,5000000];
    assert.deepEqual(cards.map(card=>Number(card[1])), amounts);
    const approvedPrices = new Map([[15000, '£3.00'], [25000, '£3.50'], [50000, '£7.00'], [100000, '£10.00'], [250000, '£15.00'], [500000, '£25.00'], [1000000, '£50.00'], [2500000, '£75.00'], [5000000, '£90.00']]);
    for (const [,amount,card] of cards) {
        assert.ok(card.includes('<h3>£'+Number(amount).toLocaleString('en-GB')+' V-Money</h3>'));
        assert.ok(card.includes('<strong>'+approvedPrices.get(Number(amount))+'</strong>'));
        assert.match(card, /<button\b[^>]*\bdisabled\b[^>]*>Coming Soon<\/button>/);
    }
    assert.equal(catalog.packs.length, 11);
    assert.ok(!catalog.packs.some(pack => pack.id === 'v-money'));
});

test('optional support preview stays inert with no public controls or payment integration', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'expansions.html'), 'utf8');
    const preview = html.match(/<template id="support-ventureempire-preview">([\s\S]*?)<\/template>/);
    assert.ok(preview);
    const [template, contents] = preview;
    assert.match(contents, /<h3>Small coffee<\/h3>[\s\S]*?<strong>£2.00<\/strong>/);
    assert.match(contents, /<h3>Medium coffee<\/h3>[\s\S]*?<strong>£4.00<\/strong>/);
    assert.match(contents, /<h3>Large coffee<\/h3>[\s\S]*?<strong>£6.00<\/strong>/);
    assert.doesNotMatch(contents, /<(?:a|button|form|script|input|iframe)\b|on[a-z]+\s*=|https?:\/\//i);
    assert.doesNotMatch(html.replace(template, ''), /support-ventureempire-preview|Support VentureEmpire|Small coffee|Medium coffee|Large coffee/);
    const root = path.join(__dirname, '..');
    for (const file of fs.readdirSync(root).filter(file=>file.endsWith('.js'))) {
        assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'), /support-ventureempire-preview/);
    }
});

test('information guide covers every workspace page, and its anchors do not trigger game redirects', () => {
    const index = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
    const guide = fs.readFileSync(path.join(__dirname,'..','features.html'),'utf8');
    const overview = fs.readFileSync(path.join(__dirname,'..','landing.html'),'utf8');
    const routes = [...index.matchAll(/<a[^>]+data-page="([^"]+)"/g)].map(match=>match[1]);
    for (const route of routes) assert.ok(guide.includes('data-guide-item="'+route+'"'), 'Missing guide for '+route);
    for (const route of ['account','expansions']) assert.ok(guide.includes('data-guide-item="'+route+'"'));
    for (const [,anchor] of overview.matchAll(/href="features\.html#(guide-[a-z-]+)"/g)) {
        assert.ok(guide.includes('id="'+anchor+'"'));
    }
    assert.match(overview,/Regular mode \(solo\)/);
    assert.match(overview,/Practice mode/);
    assert.match(overview,/Multiplayer mode/);
    assert.match(guide,/Production-linked machinery and conveyor routing are planned/);
    assert.match(guide,/href="expansions.html"/);
});
