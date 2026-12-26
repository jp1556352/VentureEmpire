import { resolveDeveloperPermissions } from '../_shared/developer-access.mjs';

const project = Deno.env.get('SUPABASE_URL') || '';
const client = '7a91fed0-08bf-4a27-be69-041817c0d435';
const site = 'a1eaf766-b665-44fb-9c74-2267b7de8dea';
const allowedOrigins = new Set([
    'https://jp1556352.github.io',
    'http://localhost:8000',
    'http://127.0.0.1:8000'
]);
const uuid = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function headersFor(origin) {
    return {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Headers': 'content-type, apikey, x-wix-token, x-developer-token',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Cache-Control': 'no-store',
        'Vary': 'Origin'
    };
}

function reply(origin, data, status = 200) {
    return new Response(JSON.stringify(data), { status, headers: headersFor(origin) });
}

async function verifyMember(token) {
    const infoResponse = await fetch('https://www.wixapis.com/oauth2/token-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        signal: AbortSignal.timeout(10000)
    });
    if (!infoResponse.ok) return null;
    const info = await infoResponse.json();
    if (!(info.active === true || info.active === 'true') || info.clientId !== client ||
        info.siteId !== site || info.subjectType === 'VISITOR' || info.subjectType === 'APP' ||
        Number(info.exp) <= Date.now() / 1000) return null;

    const profileResponse = await fetch('https://www.wixapis.com/members/v1/members/my?fieldsets=FULL', {
        headers: { Authorization: token },
        signal: AbortSignal.timeout(10000)
    });
    if (!profileResponse.ok) return null;
    const member = (await profileResponse.json()).member;
    return uuid(member?.id) ? member : null;
}

Deno.serve(async req => {
    const origin = req.headers.get('origin') || '';
    if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: headersFor(origin) });
    if (req.method !== 'POST') return reply(origin, { error: 'Method not allowed' }, 405);

    try {
        const raw = await req.text();
        if (raw.length > 1000) return reply(origin, { error: 'Request too large' }, 413);
        let body;
        try {
            body = JSON.parse(raw);
        } catch {
            return reply(origin, { error: 'Invalid request' }, 400);
        }
        if (!body || !['access', 'developer'].includes(body.action)) {
            return reply(origin, { error: 'Invalid request' }, 400);
        }

        const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        if (!service) return reply(origin, { error: 'Expansion access service unavailable' }, 503);

        const token = req.headers.get('x-wix-token');
        if (!token || token.length > 15000) return reply(origin, { error: 'Sign in to VentureEmpire first' }, 401);
        const member = await verifyMember(token);
        if (!member) return reply(origin, { error: 'Sign in to VentureEmpire first' }, 401);

        if (body.action === 'developer') {
            const developerToken = req.headers.get('x-developer-token');
            if (!developerToken || developerToken.length > 15000) {
                return reply(origin, { error: 'Developer access denied' }, 403);
            }
            const developer = await resolveDeveloperPermissions(developerToken, {
                project,
                serviceRoleKey: service,
                memberEmail: member.loginEmail,
                fetcher: fetch
            });
            if (!developer?.master_access) return reply(origin, { error: 'Developer access denied' }, 403);
            return reply(origin, {
                permissions: { master_access: true, test_funds: developer.test_funds === true }
            });
        }

        const testAccounts = new Set((Deno.env.get('VE_EXPANSION_TEST_MEMBER_IDS') || '')
            .split(',').map(id => id.trim().toLowerCase()).filter(uuid));
        const includeTest = Deno.env.get('VE_EXPANSION_TEST_MODE') === 'true' &&
            testAccounts.has(member.id.toLowerCase());
        const result = await fetch(project + '/rest/v1/rpc/ve_expansion_access', {
            method: 'POST',
            headers: {
                apikey: service,
                Authorization: 'Bearer ' + service,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ p_member: member.id, p_include_test: includeTest }),
            signal: AbortSignal.timeout(12000)
        });
        if (!result.ok) return reply(origin, { error: 'Expansion access could not be checked' }, 503);
        const access = await result.json();
        return reply(origin, { owned: access.owned || [], test: access.test || [] });
    } catch {
        return reply(origin, { error: 'Expansion access connection unavailable. Try again.' }, 503);
    }
});
