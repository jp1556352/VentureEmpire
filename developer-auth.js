import { createClient } from
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

const productionUrl = 'https://vclrpbebqwdogtkhhxzi.supabase.co';
const productionKey = 'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL';
let client;

function configuration() {
    const local = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname);
    if (!local) return { url: productionUrl, key: productionKey };
    const config = globalThis.VentureEmpireExpansionConfig;
    const url = typeof config?.supabaseUrl === 'string' ? config.supabaseUrl.replace(/\/+$/, '') : '';
    const key = typeof config?.publishableKey === 'string' ? config.publishableKey : '';
    if (!url || !key) throw new Error('Configure a non-production Supabase test project first.');
    const parsed = new URL(url);
    if (parsed.hostname === 'vclrpbebqwdogtkhhxzi.supabase.co' ||
        (parsed.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(parsed.hostname))) {
        throw new Error('Use a local or non-production Supabase project for developer testing.');
    }
    return { url, key };
}

function getClient() {
    if (!client) {
        const { url, key } = configuration();
        try {
            globalThis.localStorage?.removeItem('ve-developer-auth');
        } catch { /* Remove any former persistent developer session when storage is available. */ }
        client = createClient(url, key, {
            auth: {
                storageKey: 've-developer-auth',
                storage: globalThis.sessionStorage,
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: false
            }
        });
    }
    return client;
}

async function memberAccessToken() {
    try {
        const api = await import('./js/wix/client.js');
        if (api.loadTokens()?.role !== 'member') return null;
        const token = await api.accessToken();
        return api.loadTokens()?.role === 'member' && typeof token === 'string' && token ? token : null;
    } catch {
        return null;
    }
}

async function requestPermissions(token, wixToken) {
    const { url, key } = configuration();
    const response = await fetch(url.replace(/\/+$/, '') + '/functions/v1/ve-expansion-access', {
        method: 'POST',
        headers: {
            apikey: key,
            'Content-Type': 'application/json',
            'x-wix-token': wixToken,
            'x-developer-token': token
        },
        body: JSON.stringify({ action: 'developer' }),
        signal: AbortSignal.timeout(15000)
    });
    let result;
    try {
        result = await response.json();
    } catch {
        result = {};
    }
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok || result.error) {
        throw new Error(result.error || 'Developer access could not be verified.');
    }
    if (result.permissions?.master_access !== true) return null;
    return { master_access: true, test_funds: result.permissions.test_funds === true };
}

export async function getDeveloperPermissions() {
    let token;
    try {
        const { data, error } = await getClient().auth.getSession();
        if (error || !data?.session?.access_token) return null;
        token = data.session.access_token;
    } catch {
        return null;
    }
    const wixToken = await memberAccessToken();
    if (!wixToken) return null;
    return requestPermissions(token, wixToken);
}

export async function developerLogin(email, password) {
    const supabase = getClient();
    const { error } = await supabase.auth.signInWithPassword({
        email,
        password
    });
    if (error) throw error;

    let permissions;
    try {
        permissions = await getDeveloperPermissions();
    } catch (permissionError) {
        await supabase.auth.signOut().catch(() => {});
        throw permissionError;
    }
    if (!permissions?.master_access) {
        await supabase.auth.signOut().catch(() => {});
        throw new Error('Sign in to the matching game account first, then check developer permissions.');
    }
    return permissions;
}

export async function developerLogout() {
    await getClient().auth.signOut();
}
