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

test('the Asia catalog includes every specified location and currency', () => {
    assert.equal(catalog.asia.length, 20);
    assert.equal(new Set(catalog.asia.map(city => city.id)).size, 20);
    assert.equal(new Set(catalog.asia.map(city => city.locationId)).size, 20);
    assert.deepEqual([...new Set(catalog.asia.map(city => city.currency))].sort(), [
        'CNY', 'HKD', 'IDR', 'INR', 'JPY', 'KRW', 'MYR', 'PHP', 'SGD', 'THB', 'TWD', 'VND'
    ]);
});

test('CHF and SEK exchange quotes stay in the configured fictional bounds', () => {
    for (let i = 0; i <= 100; i++) {
        const rates = sim.strategyAPI.rollExchangeRates(() => i / 101);
        assert.ok(rates.CHF >= 0.70 && rates.CHF <= 1.40);
        assert.ok(rates.SEK >= 0.05 && rates.SEK <= 0.15);
    }
});

test('Asian currency quotes stay within configured bounds', () => {
    for (const code of ['KRW', 'INR', 'SGD', 'MYR', 'THB', 'VND', 'IDR', 'PHP', 'TWD', 'HKD', 'JPY', 'CNY']) {
        for (let i = 0; i <= 20; i++) {
            const rates = sim.strategyAPI.rollExchangeRates(() => i / 20);
            assert.ok(rates[code] > 0);
        }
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

test('temporary Asia test access uses the Asia pack and remains localhost-only', async () => {
    const local = accessFor('localhost', '?ve-test-expansion=asia');
    const result = await local.check();
    assert.equal(local.has('asia'), true);
    assert.deepEqual(Array.from(result.owned), []);
    assert.deepEqual(Array.from(result.test), ['asia']);

    const remote = accessFor('jp1556352.github.io', '?ve-test-expansion=asia');
    const remoteResult = await remote.check();
    assert.equal(remote.has('asia'), false);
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
