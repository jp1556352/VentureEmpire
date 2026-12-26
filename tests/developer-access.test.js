'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const helperUrl = pathToFileURL(path.join(root, 'supabase', 'functions', '_shared', 'developer-access.mjs')).href;
const memberId = '90d1d854-152b-47be-8b5a-694101581ecc';
const wixMemberId = '20d1d854-152b-47be-8b5a-694101581ecc';

function okJson(value) {
    return { ok: true, status: 200, json: async () => value };
}

test('server developer permissions require matching Wix member email and a single service-role row', async () => {
    const { resolveDeveloperPermissions } = await import(helperUrl);
    const calls = [];
    const permissions = await resolveDeveloperPermissions('valid-session-token', {
        project: 'https://test-project.example/',
        serviceRoleKey: 'server-only-key',
        memberEmail: '  Developer@Example.com ',
        fetcher: async (url, options) => {
            calls.push({ url: String(url), options });
            if (String(url).endsWith('/auth/v1/user')) {
                assert.equal(options.headers.apikey, 'server-only-key');
                assert.equal(options.headers.Authorization, 'Bearer valid-session-token');
                return okJson({ id: memberId, email: 'developer@example.com', is_anonymous: false });
            }
            return okJson([{ master_access: true, test_funds: false }]);
        }
    });

    assert.deepEqual(permissions, { master_access: true, test_funds: false });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, 'https://test-project.example/auth/v1/user');
    assert.equal(calls[1].url.startsWith('https://test-project.example/rest/v1/developer_access?'), true);
    assert.match(calls[1].url, /select=master_access%2Ctest_funds/);
    assert.match(calls[1].url, new RegExp('user_id=eq\\.' + memberId));
    assert.match(calls[1].url, /limit=2/);
    assert.equal(calls[1].options.headers.apikey, 'server-only-key');
    assert.equal(calls[1].options.headers.Authorization, 'Bearer server-only-key');
});

test('invalid or unbound developer sessions fail closed before reading permissions', async () => {
    const { resolveDeveloperPermissions } = await import(helperUrl);
    let calls = 0;
    const fetcher = async () => {
        calls++;
        return okJson([{ master_access: true, test_funds: true }]);
    };
    const options = {
        project: 'https://test-project.example',
        serviceRoleKey: 'server-only-key',
        memberEmail: 'developer@example.com',
        fetcher
    };

    assert.equal(await resolveDeveloperPermissions('', options), null);
    assert.equal(await resolveDeveloperPermissions('x'.repeat(15001), options), null);
    assert.equal(await resolveDeveloperPermissions('token', { ...options, project: '' }), null);
    assert.equal(await resolveDeveloperPermissions('token', { ...options, serviceRoleKey: '' }), null);
    assert.equal(await resolveDeveloperPermissions('token', { ...options, memberEmail: '   ' }), null);
    assert.equal(calls, 0);

    const authFailure = await resolveDeveloperPermissions('invalid', {
        ...options,
        fetcher: async (url) => {
            calls++;
            assert.match(String(url), /\/auth\/v1\/user$/);
            return { ok: false, status: 401, json: async () => ({}) };
        }
    });
    assert.equal(authFailure, null);
    assert.equal(calls, 1);

    for (const user of [
        { id: 'not-a-uuid', email: 'developer@example.com' },
        { id: memberId, email: 'developer@example.com', is_anonymous: true },
        { id: memberId, email: '' },
        { id: memberId, email: 'other@example.com' },
        { id: memberId }
    ]) {
        let queries = 0;
        const result = await resolveDeveloperPermissions('token', {
            ...options,
            fetcher: async (url) => {
                if (String(url).endsWith('/auth/v1/user')) return okJson(user);
                queries++;
                return okJson([{ master_access: true, test_funds: true }]);
            }
        });
        assert.equal(result, null);
        assert.equal(queries, 0);
    }
});

test('ambiguous, missing or malformed permissions fail closed and service errors reject', async () => {
    const { resolveDeveloperPermissions } = await import(helperUrl);
    const base = {
        project: 'https://test-project.example',
        serviceRoleKey: 'server-only-key',
        memberEmail: 'developer@example.com'
    };
    const user = { id: memberId, email: 'developer@example.com' };
    const rows = async value => resolveDeveloperPermissions('token', {
        ...base,
        fetcher: async url => String(url).endsWith('/auth/v1/user') ? okJson(user) : okJson(value)
    });

    assert.equal(await rows([]), null);
    assert.equal(await rows([{ master_access: true }, { master_access: true }]), null);
    assert.equal(await rows({ master_access: true }), null);
    const malformed = await rows([{ master_access: 'true', test_funds: 1 }]);
    assert.equal(malformed.master_access, false);
    assert.equal(malformed.test_funds, false);

    await assert.rejects(resolveDeveloperPermissions('token', {
        ...base,
        fetcher: async url => String(url).endsWith('/auth/v1/user')
            ? okJson(user)
            : { ok: false, status: 503, json: async () => ({}) }
    }), /could not be checked/);
    await assert.rejects(resolveDeveloperPermissions('token', {
        ...base,
        fetcher: async () => { throw new Error('network'); }
    }), /could not be checked/);
});

test('browser developer auth never reads the permission table and uses session storage', () => {
    const auth = source('developer-auth.js');
    assert.doesNotMatch(auth, /developer_access/);
    assert.doesNotMatch(auth, /service_role|SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(auth, /\.from\(/);
    assert.match(auth, /storageKey: 've-developer-auth'/);
    assert.match(auth, /storage: globalThis\.sessionStorage/);
    assert.match(auth, /localStorage\?\.removeItem\('ve-developer-auth'\)/);
    assert.match(auth, /'x-developer-token': token/);
    assert.match(auth, /'x-wix-token': wixToken/);
    assert.match(auth, /action: 'developer'/);
    assert.doesNotMatch(source('expansion-access.js'), /from\('developer_access'\)/);

    const migration = source('supabase/migrations/20261226110000_ventureempire_server_developer_access.sql');
    assert.match(migration, /to_regclass\('public\.developer_access'\)/);
    assert.match(migration, /alter table public\.developer_access enable row level security/);
    assert.match(migration, /drop policy if exists "Read own permissions" on public\.developer_access/);
    assert.match(migration, /revoke all on public\.developer_access from public, anon, authenticated/);
    assert.match(migration, /grant select on public\.developer_access to service_role/);
    assert.doesNotMatch(migration, /grant select[^;]*to authenticated/i);
    const earlier = source('supabase/migrations/20261226100528_ventureempire_harden_developer_permission_reads.sql');
    assert.match(earlier, /revoke insert, update, delete, truncate, references, trigger on public\.developer_access from authenticated/);
    assert.match(earlier, /coalesce\(\(select auth\.jwt\(\)->>'is_anonymous'\),'false'\) <> 'true'/);
});

function loadDeveloperAuth({
    hostname = 'example.org',
    config,
    session = { access_token: 'dev-token' },
    memberRole = 'member',
    memberToken = 'wix-member-token',
    fetchImpl,
    signInError = null
} = {}) {
    let code = source('developer-auth.js');
    code = code.slice(code.indexOf('const productionUrl'));
    code = code.replace(/^export /gm, '');
    const importText = "await import('./js/wix/client.js')";
    assert.ok(code.includes(importText));
    code = code.replace(importText, 'await testWixClient()');
    code += '\n;globalThis.__developerAuth = { getDeveloperPermissions, developerLogin, developerLogout };';

    const sessionStorage = { name: 'session-storage' };
    const removed = [];
    const clientCalls = [];
    const authCalls = { signOut: 0, signIn: [] };
    const createClient = (url, key, options) => {
        clientCalls.push({ url, key, options });
        return {
            auth: {
                async getSession() {
                    return { data: { session }, error: null };
                },
                async signInWithPassword(credentials) {
                    authCalls.signIn.push(credentials);
                    return signInError ? { error: signInError } : { data: { session }, error: null };
                },
                async signOut() {
                    authCalls.signOut++;
                    return { error: null };
                }
            }
        };
    };
    const context = vm.createContext({
        location: { hostname },
        VentureEmpireExpansionConfig: config,
        localStorage: { removeItem: key => removed.push(key) },
        sessionStorage,
        createClient,
        testWixClient: async () => ({
            loadTokens: () => ({ role: memberRole }),
            accessToken: async () => memberToken
        }),
        fetch: fetchImpl || (async () => { throw new Error('Unexpected fetch'); }),
        URL, URLSearchParams, AbortSignal
    });
    vm.runInContext(code, context);
    return { api: context.__developerAuth, context, clientCalls, removed, sessionStorage, authCalls };
}

test('browser developer auth sends both tokens to the server and fails closed', async () => {
    const requests = [];
    const { api, clientCalls, removed, sessionStorage } = loadDeveloperAuth({
        fetchImpl: async (url, options) => {
            requests.push({ url: String(url), options });
            return { ok: true, status: 200, json: async () => ({ permissions: { master_access: true, test_funds: true } }) };
        }
    });
    assert.equal(JSON.stringify(await api.getDeveloperPermissions()), JSON.stringify({ master_access: true, test_funds: true }));
    assert.equal(removed.includes('ve-developer-auth'), true);
    assert.equal(clientCalls.length, 1);
    assert.equal(clientCalls[0].url, 'https://vclrpbebqwdogtkhhxzi.supabase.co');
    assert.equal(clientCalls[0].options.auth.storageKey, 've-developer-auth');
    assert.equal(clientCalls[0].options.auth.storage, sessionStorage);
    assert.equal(clientCalls[0].options.auth.detectSessionInUrl, false);
    assert.equal(clientCalls[0].options.auth.autoRefreshToken, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://vclrpbebqwdogtkhhxzi.supabase.co/functions/v1/ve-expansion-access');
    assert.equal(requests[0].options.method, 'POST');
    assert.equal(requests[0].options.headers.apikey, 'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL');
    assert.equal(requests[0].options.headers['x-wix-token'], 'wix-member-token');
    assert.equal(requests[0].options.headers['x-developer-token'], 'dev-token');
    assert.deepEqual(JSON.parse(requests[0].options.body), { action: 'developer' });

    const noSession = loadDeveloperAuth({ session: null });
    assert.equal(await noSession.api.getDeveloperPermissions(), null);

    const visitor = loadDeveloperAuth({ memberRole: 'visitor' });
    assert.equal(await visitor.api.getDeveloperPermissions(), null);
    assert.equal(visitor.clientCalls.length, 1);

    const denied = loadDeveloperAuth({
        fetchImpl: async () => ({ ok: false, status: 403, json: async () => ({ error: 'Developer access denied' }) })
    });
    assert.equal(await denied.api.getDeveloperPermissions(), null);

    const nonMaster = loadDeveloperAuth({
        fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ permissions: { master_access: false, test_funds: true } }) })
    });
    assert.equal(await nonMaster.api.getDeveloperPermissions(), null);

    const unavailable = loadDeveloperAuth({
        fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({ error: 'Expansion access service unavailable' }) })
    });
    await assert.rejects(unavailable.api.getDeveloperPermissions(), /service unavailable/);
});

test('browser developer login clears sessions on denial or verification failure', async () => {
    const success = loadDeveloperAuth({
        fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ permissions: { master_access: true, test_funds: true } }) })
    });
    assert.equal(JSON.stringify(await success.api.developerLogin('dev@example.com', 'password')),
        JSON.stringify({ master_access: true, test_funds: true }));
    assert.equal(JSON.stringify(success.authCalls.signIn), JSON.stringify([{ email: 'dev@example.com', password: 'password' }]));
    assert.equal(success.authCalls.signOut, 0);

    const denied = loadDeveloperAuth({
        fetchImpl: async () => ({ ok: false, status: 403, json: async () => ({ error: 'Developer access denied' }) })
    });
    await assert.rejects(denied.api.developerLogin('dev@example.com', 'password'),
        /matching game account/);
    assert.equal(denied.authCalls.signOut, 1);

    const failed = loadDeveloperAuth({
        fetchImpl: async () => { throw new Error('offline'); }
    });
    await assert.rejects(failed.api.developerLogin('dev@example.com', 'password'), /offline/);
    assert.equal(failed.authCalls.signOut, 1);

    const badCredentials = loadDeveloperAuth({ signInError: new Error('Invalid login credentials') });
    await assert.rejects(badCredentials.api.developerLogin('dev@example.com', 'wrong'), /Invalid login/);
    assert.equal(badCredentials.authCalls.signOut, 0);
});

test('local developer testing rejects the production project and uses configured test projects', async () => {
    const missing = loadDeveloperAuth({ hostname: 'localhost' });
    assert.equal(await missing.api.getDeveloperPermissions(), null);
    assert.equal(missing.clientCalls.length, 0);
    await assert.rejects(missing.api.developerLogin('dev@example.com', 'password'), /non-production Supabase test project/);

    const production = loadDeveloperAuth({
        hostname: '127.0.0.1',
        config: {
            supabaseUrl: 'https://vclrpbebqwdogtkhhxzi.supabase.co',
            publishableKey: 'test-key'
        }
    });
    assert.equal(await production.api.getDeveloperPermissions(), null);
    await assert.rejects(production.api.developerLogin('dev@example.com', 'password'), /non-production Supabase project/);

    const requests = [];
    const local = loadDeveloperAuth({
        hostname: 'localhost',
        config: { supabaseUrl: 'http://localhost:54321/', publishableKey: 'local-publishable-key' },
        fetchImpl: async (url, options) => {
            requests.push({ url: String(url), options });
            return { ok: true, status: 200, json: async () => ({ permissions: { master_access: true, test_funds: false } }) };
        }
    });
    assert.equal(JSON.stringify(await local.api.getDeveloperPermissions()), JSON.stringify({ master_access: true, test_funds: false }));
    assert.equal(local.clientCalls[0].url, 'http://localhost:54321');
    assert.equal(requests[0].url, 'http://localhost:54321/functions/v1/ve-expansion-access');
    assert.equal(requests[0].options.headers.apikey, 'local-publishable-key');
});

function loadExpansionEndpoint(env, fetchImpl) {
    const { resolveDeveloperPermissions } = require(path.join(root, 'supabase', 'functions', '_shared', 'developer-access.mjs'));
    let handler;
    let code = source('supabase/functions/ve-expansion-access/index.js');
    const importLine = "import { resolveDeveloperPermissions } from '../_shared/developer-access.mjs';";
    assert.ok(code.includes(importLine));
    code = code.replace(importLine, '');
    const context = vm.createContext({
        Deno: { env: { get: key => env[key] }, serve(handlerFn) { handler = handlerFn; } },
        resolveDeveloperPermissions,
        fetch: fetchImpl,
        Response, Request, URL, URLSearchParams, AbortSignal, Date, Number, Set, TextEncoder
    });
    vm.runInContext(code, context);
    return handler;
}

function fakeRequest({ method = 'POST', headers = {}, body = '' } = {}) {
    const normalized = new Headers();
    for (const [key, value] of Object.entries(headers)) normalized.set(key, value);
    return {
        method,
        headers: normalized,
        async text() { return typeof body === 'string' ? body : JSON.stringify(body); }
    };
}

const wixInfo = {
    active: true,
    clientId: '7a91fed0-08bf-4a27-be69-041817c0d435',
    siteId: 'a1eaf766-b665-44fb-9c74-2267b7de8dea',
    subjectType: 'MEMBER',
    exp: Math.floor(Date.now() / 1000) + 3600
};
const allowedOrigin = 'https://jp1556352.github.io';
const projectUrl = 'https://test-project.supabase.co';
const endpointEnv = {
    SUPABASE_URL: projectUrl,
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key'
};

function expansionBackend({
    memberEmail = 'developer@example.com',
    authUser = { id: memberId, email: 'developer@example.com', is_anonymous: false },
    permissionRows = [{ master_access: true, test_funds: true }],
    authOk = true,
    permissionStatus = 200,
    memberProfile = true
} = {}) {
    const calls = [];
    const fetcher = async (url, options = {}) => {
        const target = String(url);
        calls.push({ url: target, options });
        if (target === 'https://www.wixapis.com/oauth2/token-info') return okJson(wixInfo);
        if (target.startsWith('https://www.wixapis.com/members/v1/members/my')) {
            return memberProfile ? okJson({ member: { id: wixMemberId, loginEmail: memberEmail } }) : { ok: false, status: 401, json: async () => ({}) };
        }
        if (target === projectUrl + '/auth/v1/user') return authOk ? okJson(authUser) : { ok: false, status: 401, json: async () => ({}) };
        if (target.startsWith(projectUrl + '/rest/v1/developer_access?')) {
            return { ok: permissionStatus === 200, status: permissionStatus, json: async () => permissionRows };
        }
        if (target === projectUrl + '/rest/v1/rpc/ve_expansion_access') {
            const payload = JSON.parse(options.body);
            return okJson({ owned: payload.p_member === wixMemberId ? ['europe'] : [], test: payload.p_include_test ? ['asia'] : [] });
        }
        throw new Error('Unexpected fetch ' + target);
    };
    return { fetcher, calls };
}

test('expansion endpoint supports server developer verification with Wix email binding', async () => {
    const requests = [];
    const backend = expansionBackend();
    const handler = loadExpansionEndpoint(endpointEnv, async (url, options) => {
        requests.push(String(url));
        return backend.fetcher(url, options);
    });

    const response = await handler(fakeRequest({
        headers: {
            origin: allowedOrigin,
            'content-type': 'application/json',
            'x-wix-token': 'wix-token',
            'x-developer-token': 'developer-token'
        },
        body: { action: 'developer' }
    }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { permissions: { master_access: true, test_funds: true } });
    assert.equal(response.headers.get('Access-Control-Allow-Headers'),
        'content-type, apikey, x-wix-token, x-developer-token');
    const profileCall = backend.calls.find(call => call.url.includes('/members/v1/members/my'));
    assert.match(profileCall.url, /\?fieldsets=FULL$/);
    assert.equal(profileCall.options.headers.Authorization, 'wix-token');
    const authCall = backend.calls.find(call => call.url === projectUrl + '/auth/v1/user');
    assert.equal(authCall.options.headers.Authorization, 'Bearer developer-token');
    assert.equal(backend.calls.filter(call => call.url.includes('/rest/v1/developer_access?')).length, 1);
});

test('expansion endpoint developer action fails closed for missing, mismatched or invalid identity', async () => {
    const post = (backend, headers = {}, body = { action: 'developer' }, env = endpointEnv) =>
        loadExpansionEndpoint(env, backend.fetcher)(fakeRequest({
            headers: {
                origin: allowedOrigin,
                'content-type': 'application/json',
                'x-wix-token': 'wix-token',
                'x-developer-token': 'developer-token',
                ...headers
            },
            body
        }));

    const wrongOrigin = await post(expansionBackend(), { origin: 'https://evil.example' });
    assert.equal(wrongOrigin.status, 403);

    const missingWix = await post(expansionBackend(), { 'x-wix-token': '' });
    assert.equal(missingWix.status, 401);
    const missingDeveloper = await post(expansionBackend(), { 'x-developer-token': '' });
    assert.equal(missingDeveloper.status, 403);

    const mismatched = expansionBackend({ authUser: { id: memberId, email: 'other@example.com' } });
    const mismatchResponse = await post(mismatched);
    assert.equal(mismatchResponse.status, 403);
    assert.equal(mismatched.calls.some(call => call.url.includes('/rest/v1/developer_access?')), false);

    const anonymous = expansionBackend({ authUser: { id: memberId, email: 'developer@example.com', is_anonymous: true } });
    assert.equal((await post(anonymous)).status, 403);
    assert.equal(anonymous.calls.some(call => call.url.includes('/rest/v1/developer_access?')), false);

    const noEmail = expansionBackend({ memberEmail: '' });
    assert.equal((await post(noEmail)).status, 403);

    for (const permissionRows of [[], [{ master_access: true }, { master_access: true }], [{ master_access: false, test_funds: true }]]) {
        const backend = expansionBackend({ permissionRows });
        assert.equal((await post(backend)).status, 403);
    }

    const noTestFunds = expansionBackend({ permissionRows: [{ master_access: true, test_funds: false }] });
    const response = await post(noTestFunds);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { permissions: { master_access: true, test_funds: false } });

    const invalidAuth = expansionBackend({ authOk: false });
    assert.equal((await post(invalidAuth)).status, 403);
    assert.equal(invalidAuth.calls.some(call => call.url.includes('/rest/v1/developer_access?')), false);

    const serviceDown = expansionBackend({ permissionStatus: 503 });
    assert.equal((await post(serviceDown)).status, 503);

    const offline = await post({ fetcher: async () => { throw new Error('network unavailable'); } });
    assert.equal(offline.status, 503);

    const noProfile = expansionBackend({ memberProfile: false });
    assert.equal((await post(noProfile)).status, 401);

    const noService = await post(expansionBackend(), {}, { action: 'developer' }, { SUPABASE_URL: projectUrl });
    assert.equal(noService.status, 503);
});

test('expansion access remains Wix-owned and persists existing test grant behaviour', async () => {
    const backend = expansionBackend();
    const handler = loadExpansionEndpoint({
        ...endpointEnv,
        VE_EXPANSION_TEST_MODE: 'true',
        VE_EXPANSION_TEST_MEMBER_IDS: wixMemberId
    }, backend.fetcher);
    const response = await handler(fakeRequest({
        headers: { origin: allowedOrigin, 'content-type': 'application/json', 'x-wix-token': 'wix-token' },
        body: { action: 'access' }
    }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { owned: ['europe'], test: ['asia'] });
    const rpcCall = backend.calls.find(call => call.url === projectUrl + '/rest/v1/rpc/ve_expansion_access');
    assert.deepEqual(JSON.parse(rpcCall.options.body), { p_member: wixMemberId, p_include_test: true });

    const noWix = loadExpansionEndpoint(endpointEnv, backend.fetcher);
    const denied = await noWix(fakeRequest({
        headers: {
            origin: allowedOrigin,
            'content-type': 'application/json',
            'x-developer-token': 'developer-token'
        },
        body: { action: 'access' }
    }));
    assert.equal(denied.status, 401);

    const options = await noWix(fakeRequest({
        method: 'OPTIONS',
        headers: { origin: allowedOrigin }
    }));
    assert.equal(options.status, 204);
    assert.match(options.headers.get('Access-Control-Allow-Headers'), /x-developer-token/);

    const invalidBody = await noWix(fakeRequest({
        headers: { origin: allowedOrigin, 'content-type': 'application/json', 'x-wix-token': 'wix-token' },
        body: '{'
    }));
    assert.equal(invalidBody.status, 400);
});
