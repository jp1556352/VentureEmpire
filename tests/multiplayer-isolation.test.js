'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const teamProject = 'https://vclrpbebqwdogtkhhxzi.supabase.co';
const roomId = '11111111-1111-4111-8111-111111111111';
const candidateId = '22222222-2222-4222-8222-222222222222';
const memberId = '20d1d854-152b-47be-8b5a-694101581ecc';
const teamEnv = { SUPABASE_SERVICE_ROLE_KEY: 'service-role-key' };
const wixInfo = {
    active: true,
    clientId: '7a91fed0-08bf-4a27-be69-041817c0d435',
    siteId: 'a1eaf766-b665-44fb-9c74-2267b7de8dea',
    subjectType: 'MEMBER',
    exp: Math.floor(Date.now() / 1000) + 3600
};

const okJson = value => ({ ok: true, status: 200, json: async () => value });

function fakeRequest({ method = 'POST', headers = {}, body = '' } = {}) {
    const normalized = Object.fromEntries(
        Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])
    );
    return {
        method,
        headers: { get: key => normalized[key.toLowerCase()] ?? null },
        async text() { return typeof body === 'string' ? body : JSON.stringify(body); }
    };
}

function loadTeamEndpoint(env, fetchImpl) {
    let handler;
    const code = source('supabase/functions/ve-team-account/index.js');
    const context = vm.createContext({
        Deno: { env: { get: key => env[key] }, serve(handlerFn) { handler = handlerFn; } },
        fetch: fetchImpl,
        Response, Request, URL, URLSearchParams, AbortSignal, Date, Number, Set, TextEncoder, JSON
    });
    vm.runInContext(code, context);
    return handler;
}

function teamBackend({ rpcResult = { id: roomId, approved: true }, rpcStatus = 200, profileStatus = 200, infoStatus = 200 } = {}) {
    const calls = [];
    const fetcher = async (url, options = {}) => {
        const target = String(url);
        calls.push({ url: target, options });
        if (target === 'https://www.wixapis.com/oauth2/token-info') {
            return infoStatus === 200 ? okJson(wixInfo) : { ok: false, status: infoStatus, json: async () => ({}) };
        }
        if (target === 'https://www.wixapis.com/members/v1/members/my') {
            return profileStatus === 200
                ? okJson({ member: { id: memberId, profile: { nickname: 'Host' } } })
                : { ok: false, status: profileStatus, json: async () => ({}) };
        }
        if (target === teamProject + '/rest/v1/rpc/ve_team_member') {
            return {
                ok: rpcStatus === 200,
                status: rpcStatus,
                json: async () => rpcResult
            };
        }
        throw new Error('Unexpected fetch ' + target);
    };
    return { fetcher, calls, rpcCalls: () => calls.filter(call => call.url === teamProject + '/rest/v1/rpc/ve_team_member') };
}

async function postTeam(backend, body, { headers = {}, env = teamEnv } = {}) {
    return loadTeamEndpoint(env, backend.fetcher)(fakeRequest({
        headers: { 'x-wix-token': 'wix-token', ...headers },
        body
    }));
}

const normalCompany = () => ({
    name: 'Shared-MP',
    week: 1,
    products: [],
    money: 60000,
    sharedMoney: 15000,
    cities: ['Amesbury'],
    otherLocations: {},
    strategy: { countries: ['Ireland'], supplier: null },
    description: 'Developer notes are allowed in a description'
});

test('team account endpoint forwards normal create, save and membership actions to the RPC', async () => {
    const code = 'a'.repeat(32);
    for (const [body, expectedAction] of [
        [{ action: 'create', code, company: normalCompany() }, 'create'],
        [{ action: 'save', room: roomId, expected: 3, company: { ...normalCompany(), week: 2 } }, 'save'],
        [{ action: 'join', code }, 'join'],
        [{ action: 'list' }, 'list'],
        [{ action: 'approve', room: roomId, candidate: candidateId }, 'approve'],
        [{ action: 'delete_yes', room: roomId, candidate: roomId }, 'delete_yes']
    ]) {
        const backend = teamBackend();
        const response = await postTeam(backend, body);
        assert.equal(response.status, 200);
        const rpc = backend.rpcCalls();
        assert.equal(rpc.length, 1);
        assert.equal(rpc[0].options.headers.apikey, 'service-role-key');
        assert.equal(rpc[0].options.headers.Authorization, 'Bearer service-role-key');
        assert.equal(rpc[0].options.headers['Content-Type'], 'application/json');
        const payload = JSON.parse(rpc[0].options.body);
        assert.equal(payload.p_action, expectedAction);
        assert.equal(payload.p_member, memberId);
        assert.equal(payload.p_name, 'Host');
        if (body.company) assert.equal(JSON.stringify(payload.p_company), JSON.stringify(body.company));
        else assert.equal(payload.p_company, null);
    }
});

test('team account endpoint rejects developer and privilege fields before the RPC', async () => {
    const malicious = [
        { ...normalCompany(), developerTest: true },
        { ...normalCompany(), Developer_Test: true },
        { ...normalCompany(), developerAccess: true },
        { ...normalCompany(), master_access: true },
        { ...normalCompany(), testFunds: 100000 },
        { ...normalCompany(), testMode: true },
        { ...normalCompany(), entitlements: ['careers'] },
        { ...normalCompany(), expansionAccess: ['europe'] },
        { ...normalCompany(), ownedPacks: ['careers'] },
        { ...normalCompany(), admin: true },
        { ...normalCompany(), strategy: { ...normalCompany().strategy, developerPacks: ['careers'] } },
        { ...normalCompany(), otherLocations: { x: { test_mode: true } } },
        { ...normalCompany(), products: [{ name: 'Widget', admin: true }] },
        { ...normalCompany(), lastWeek: { history: [{ privileges: true }] } }
    ];

    for (const action of ['create', 'save']) {
        for (const company of malicious) {
            const backend = teamBackend();
            const body = action === 'create'
                ? { action, code: 'b'.repeat(32), company }
                : { action, room: roomId, expected: 1, company };
            const response = await postTeam(backend, body);
            assert.equal(response.status, 400, action + ' accepted ' + JSON.stringify(company));
            assert.deepEqual(await response.json(), { error: 'Invalid company' });
            assert.equal(backend.rpcCalls().length, 0);
        }

        const backend = teamBackend();
        const rawCompany = JSON.stringify(normalCompany()).slice(0, -1) +
            ',"__proto__":{"polluted":true}}';
        const raw = action === 'create'
            ? '{"action":"create","code":"' + 'c'.repeat(32) + '","company":' + rawCompany + '}'
            : '{"action":"save","room":"' + roomId + '","expected":1,"company":' + rawCompany + '}';
        const response = await postTeam(backend, raw);
        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), { error: 'Invalid company' });
        assert.equal(backend.rpcCalls().length, 0);
    }
});

test('team account endpoint validates actions, company shape, requests and backend failures', async () => {
    const invalid = [
        [{ action: 'unknown' }, 400, /Invalid request/],
        [{ action: 'create', code: 'a'.repeat(32) }, 400, /Invalid company/],
        [{ action: 'save', room: roomId, company: { ...normalCompany(), products: null } }, 400, /Invalid company/],
        [{ action: 'create', code: 'a'.repeat(32), company: { ...normalCompany(), name: 7 } }, 400, /Invalid company/],
        [{ action: 'create', code: 'a'.repeat(32), company: { ...normalCompany(), week: 'one' } }, 400, /Invalid company/],
        [{ action: 'create', code: 'a'.repeat(32), company: { ...normalCompany(), products: {} } }, 400, /Invalid company/],
        [{ action: 'save', room: 'not-a-room', company: normalCompany() }, 400, /Invalid team/],
        [{ action: 'approve', room: roomId, candidate: 'not-a-member' }, 400, /Invalid request/]
    ];
    for (const [body, status, message] of invalid) {
        const response = await postTeam(teamBackend(), body);
        assert.equal(response.status, status);
        assert.match((await response.json()).error, message);
    }

    const oversized = await postTeam(teamBackend(), 'x'.repeat(1600001));
    assert.equal(oversized.status, 413);

    const malformed = await postTeam(teamBackend(), '{');
    assert.equal(malformed.status, 400);

    const getResponse = await loadTeamEndpoint(teamEnv, teamBackend().fetcher)(fakeRequest({ method: 'GET' }));
    assert.equal(getResponse.status, 405);

    const options = await loadTeamEndpoint(teamEnv, teamBackend().fetcher)(fakeRequest({ method: 'OPTIONS' }));
    assert.equal(options.status, 204);
    assert.equal(options.headers.get('Access-Control-Allow-Origin'), 'https://jp1556352.github.io');

    const signedOut = await postTeam(teamBackend(), { action: 'list' }, { headers: { 'x-wix-token': '' } });
    assert.equal(signedOut.status, 401);

    const badProfile = await postTeam(teamBackend({ profileStatus: 401 }), { action: 'list' });
    assert.equal(badProfile.status, 401);

    const noService = await postTeam(teamBackend(), { action: 'list' }, { env: {} });
    assert.equal(noService.status, 503);

    const rpcDown = await postTeam(teamBackend({ rpcStatus: 503 }), { action: 'list' });
    assert.equal(rpcDown.status, 503);

    const rpcDenied = await postTeam(teamBackend({ rpcResult: { error: 'Membership approval required' } }), { action: 'save', room: roomId, expected: 1, company: normalCompany() });
    assert.equal(rpcDenied.status, 403);
    assert.deepEqual(await rpcDenied.json(), { error: 'Membership approval required' });

    const offline = loadTeamEndpoint(teamEnv, async () => { throw new Error('network down'); });
    const network = await offline(fakeRequest({ method: 'POST', headers: { 'x-wix-token': 'wix-token' }, body: { action: 'list' } }));
    assert.equal(network.status, 503);
});

test('team privilege isolation migration enforces the payload allowlist on create and save', () => {
    const migration = source('supabase/migrations/20261226110100_ventureempire_team_privilege_isolation.sql');
    assert.match(migration, /create or replace function ve_private\.ve_team_payload_allowed\(p_value jsonb\)/i);
    assert.match(migration, /'developertest'/i);
    assert.match(migration, /'master_access'/i);
    assert.match(migration, /'entitlements'/i);
    assert.match(migration, /lower\(k\) = any\(forbidden\)/i);
    assert.match(migration, /when 'array' then/i);
    const guards = migration.match(/if ve_private\.ve_team_payload_allowed\(p_company\) is not true then return jsonb_build_object\('error','Invalid company'\); end if;/g) || [];
    assert.equal(guards.length, 2);
    assert.match(migration, /revoke all on function ve_private\.ve_team_payload_allowed\(jsonb\) from public, anon, authenticated/i);
    assert.match(migration, /grant execute on function ve_private\.ve_team_payload_allowed\(jsonb\) to service_role/i);
    assert.match(migration, /revoke all on function public\.ve_team_member\(uuid,text,text,uuid,text,bigint,jsonb,uuid\) from public,anon,authenticated/i);
    assert.match(migration, /grant execute on function public\.ve_team_member\(uuid,text,text,uuid,text,bigint,jsonb,uuid\) to service_role/i);
    assert.match(migration, /'\{money\}','60000'::jsonb/);
    assert.match(migration, /'sharedMoney'.*15000/s);
    assert.doesNotMatch(migration, /grant execute[^;]*to authenticated/i);
});

test('cloud saves and public snapshots reject developer or privilege payloads', async () => {
    const cloud = vm.createContext({ TextEncoder });
    vm.runInContext(source('cloud-saves.js') + ';globalThis.service = CloudSaves.service;', cloud);
    for (const state of [
        { name: 'Marked', week: 1, developerTest: true },
        { name: 'Nested', week: 1, strategy: { master_access: true } },
        { name: 'Entitled', week: 1, entitlements: ['careers'] }
    ]) {
        let writes = 0;
        const saves = cloud.service({
            getItemById: async () => ({ _id: 'id', savedAt: 'same' }),
            insertItem: async () => { writes++; throw new Error('must not write'); },
            patchItemFields: async () => { writes++; throw new Error('must not write'); }
        });
        await assert.rejects(saves.create(state), /Developer test companies cannot be saved online/);
        await assert.rejects(saves.update({ id: 'id', stamp: 'same' }, state), /Developer test companies cannot be saved online/);
        assert.equal(writes, 0);
    }

    const sim = require('../simulation');
    const PublicBusinesses = require('../public-businesses');
    const base = sim.migrate({
        name: 'Public', industry: 'Technology', cities: ['London'], products: []
    });
    const marked = { ...base, developerTest: true };
    const nested = { ...base, strategy: { ...base.strategy, test_funds: true } };
    assert.throws(() => PublicBusinesses.snapshot(marked, sim), /Developer test companies cannot be published/);
    assert.throws(() => PublicBusinesses.snapshot(nested, sim), /Developer test companies cannot be published/);

    let requests = 0;
    const service = PublicBusinesses.service({
        getItemById: async () => { requests++; return null; },
        wixRequest: async () => { requests++; throw new Error('must not publish'); },
        patchItemFields: async () => { requests++; throw new Error('must not publish'); }
    }, sim);
    const item = { _id: roomId, payload: { json: JSON.stringify(marked) }, savedAt: 'same' };
    await assert.rejects(service.publish(item), /Developer test companies cannot be published/);
    assert.equal(requests, 0);
});
