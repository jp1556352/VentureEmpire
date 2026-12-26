'use strict';

function createExpansionAccess({ loadClient, fetcher, getLocation } = {}) {
    const productionEndpoint = 'https://vclrpbebqwdogtkhhxzi.supabase.co/functions/v1/ve-expansion-access';
    const productionPublicKey = 'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL';
    const clientLoader = loadClient || (() => import('./js/wix/client.js'));
    const request = fetcher || ((...args) => fetch(...args));
    const pageLocation = getLocation || (() => globalThis.location);
    let status = { verified: false, owned: [], test: [], error: null };
    let checkedAt = 0;
    let pending = null;
    let generation = 0;
    const cacheMs = 30000;

    function localTestPack() {
        const current = pageLocation();
        const host = current?.hostname;
        const requested = new URLSearchParams(current?.search || '').get('ve-test-expansion');
        return ['localhost', '127.0.0.1'].includes(host) && requested === 'europe' ? 'europe' : null;
    }

    function accessBackend() {
        const host = pageLocation()?.hostname;
        if (['localhost', '127.0.0.1'].includes(host)) {
            const config = globalThis.VentureEmpireExpansionConfig;
            const base = typeof config?.supabaseUrl === 'string' ? config.supabaseUrl.replace(/\/+$/, '') : '';
            const key = typeof config?.publishableKey === 'string' ? config.publishableKey : '';
            if (!base || !key) throw new Error('Configure a non-production Supabase test project first.');
            const url = new URL(base);
            if (url.hostname === 'vclrpbebqwdogtkhhxzi.supabase.co' ||
                (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname))) {
                throw new Error('Use a local or non-production Supabase project for testing.');
            }
            return { endpoint: base + '/functions/v1/ve-expansion-access', publicKey: key };
        }
        return { endpoint: productionEndpoint, publicKey: productionPublicKey };
    }

    let masterPacks = [];
    let masterRequest = 0;
    function revokeDeveloper() {
        ++masterRequest;
        masterPacks = [];
    }
    async function verifyDeveloper() {
        const version = ++masterRequest;
        const { getDeveloperPermissions } = await import('./developer-auth.js?v=3');
        const access = await getDeveloperPermissions();
        if (version !== masterRequest) return null;
        masterPacks = access?.master_access ? ExpansionCatalog.packs.map(pack => pack.id) : [];
        return access;
    }
    function snapshot() {
        if (masterPacks.length) return {
            verified: true, owned: [...status.owned], test: [...masterPacks],
            checked: true, loading: false, error: null
        };
        return { ...status, owned: [...status.owned], test: [...status.test],
            checked: checkedAt > 0, loading: Boolean(pending) };
    }

    async function check(force = false) {
        if (masterPacks.length) return snapshot();
        const devPack = localTestPack();
        if (devPack) {
            status = { verified: true, owned: [], test: [devPack], error: null };
            checkedAt = Date.now();
            return snapshot();
        }
        if (!force && Date.now() - checkedAt < cacheMs) return snapshot();
        if (pending) return pending;
        const requestGeneration = generation;
        pending = (async () => {
            try {
                const api = await clientLoader();
                if (generation !== requestGeneration) return snapshot();
                if (api.loadTokens()?.role !== 'member') {
                    status = { verified: false, owned: [], test: [], error: 'Sign in to verify Europe access.' };
                    checkedAt = Date.now();
                    return snapshot();
                }
                const token = await api.accessToken();
                if (generation !== requestGeneration) return snapshot();
                if (api.loadTokens()?.role !== 'member') {
                    status = { verified: false, owned: [], test: [], error: 'Sign in to verify Europe access.' };
                    checkedAt = Date.now();
                    return snapshot();
                }
                const backend = accessBackend();
                const response = await request(backend.endpoint, {
                    method: 'POST',
                    headers: { apikey: backend.publicKey, 'Content-Type': 'application/json', 'x-wix-token': token },
                    body: JSON.stringify({ action: 'access' }),
                    signal: AbortSignal.timeout(15000)
                });
                const result = await response.json();
                if (!response.ok || result.error) throw new Error(result.error || 'Expansion access could not be verified.');
                if (generation !== requestGeneration) return snapshot();
                status = {
                    verified: true,
                    owned: Array.isArray(result.owned) ? result.owned : [],
                    test: Array.isArray(result.test) ? result.test : [],
                    error: null
                };
            } catch (error) {
                if (generation !== requestGeneration) return snapshot();
                status = {
                    verified: false,
                    owned: [],
                    test: [],
                    error: error?.message || 'Expansion access could not be verified.'
                };
            } finally {
                if (generation === requestGeneration) {
                    checkedAt = Date.now();
                    pending = null;
                }
            }
            return snapshot();
        })();
        return pending;
    }

    function has(packId) {
        return masterPacks.includes(packId) || status.verified && (status.owned.includes(packId) || status.test.includes(packId));
    }

    function clear() {
        generation++;
        status = { verified: false, owned: [], test: [], error: null };
        checkedAt = 0;
        pending = null;
    }

    return { check, has, snapshot, clear, verifyDeveloper, revokeDeveloper };
}

const ExpansionAccess = createExpansionAccess();
ExpansionAccess.create = createExpansionAccess;

if (typeof module !== 'undefined' && module.exports) module.exports = ExpansionAccess;
