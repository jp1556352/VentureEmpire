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
    assert.equal(catalog.packs.find(pack => pack.id === 'europe').priceMinor, 199);
    assert.deepEqual(catalog.europe.map(city => city.name), [
        'Paris', 'Berlin', 'Madrid', 'Rome', 'Amsterdam', 'Brussels', 'Zurich', 'Vienna', 'Lisbon', 'Stockholm'
    ]);
    assert.equal(new Set(catalog.europe.map(city => city.id)).size, 10);
    assert.equal(new Set(catalog.europe.map(city => city.locationId)).size, 10);
    assert.deepEqual([...new Set(catalog.europe.filter(city => city.currency === 'EUR').map(city => city.currency))], ['EUR']);
});

test('the North America catalog contains all eighteen specified markets and three currencies', () => {
    assert.equal(catalog.northAmerica.length, 18);
    assert.equal(new Set(catalog.northAmerica.map(city => city.id)).size, 18);
    assert.equal(new Set(catalog.northAmerica.map(city => city.locationId)).size, 18);
    assert.deepEqual([...new Set(catalog.northAmerica.map(city => city.currency))], ['USD', 'CAD', 'MXN']);
    assert.deepEqual(catalog.northAmerica.slice(0, 10).map(city => city.name), [
        'New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami',
        'Seattle', 'Boston', 'San Francisco', 'Dallas', 'Washington DC'
    ]);
    assert.deepEqual(catalog.northAmerica.slice(10).map(city => city.name), [
        'Toronto', 'Vancouver', 'Montreal', 'Ottawa', 'Calgary',
        'Mexico City', 'Guadalajara', 'Monterrey'
    ]);
});

test('MXN and North America temporary test access stay configurable and isolated', async () => {
    for (let i = 0; i <= 100; i++) {
        const rates = sim.strategyAPI.rollExchangeRates(() => i / 101);
        assert.ok(rates.MXN >= 0.035 && rates.MXN <= 0.055);
    }
    const local = accessFor('localhost', '?ve-test-expansion=north-america');
    const result = await local.check();
    assert.equal(local.has('north-america'), true);
    assert.deepEqual(Array.from(result.test), ['north-america']);
    assert.equal(local.has('europe'), false);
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
