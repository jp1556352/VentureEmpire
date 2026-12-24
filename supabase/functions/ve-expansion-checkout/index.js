const client = '7a91fed0-08bf-4a27-be69-041817c0d435';
const site = 'a1eaf766-b665-44fb-9c74-2267b7de8dea';
const allowedOrigins = new Set([
    'http://localhost:8000',
    'http://127.0.0.1:8000'
]);
const uuid = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

function headersFor(origin) {
    return {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Headers': 'content-type, apikey, x-wix-token',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Cache-Control': 'no-store',
        'Vary': 'Origin'
    };
}

function reply(origin, data, status = 200) {
    return new Response(JSON.stringify(data), { status, headers: headersFor(origin) });
}

function testProjectUrl() {
    try {
        const url = new URL(Deno.env.get('SUPABASE_URL') || '');
        const local = ['localhost', '127.0.0.1', 'kong'].includes(url.hostname);
        if (url.hostname === 'vclrpbebqwdogtkhhxzi.supabase.co' ||
            (url.protocol !== 'https:' && !local)) return null;
        return url.origin;
    } catch {
        return null;
    }
}

async function verifiedMember(token) {
    if (!token || token.length > 15000) return null;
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

    const profileResponse = await fetch('https://www.wixapis.com/members/v1/members/my', {
        headers: { Authorization: token },
        signal: AbortSignal.timeout(10000)
    });
    if (!profileResponse.ok) return null;
    const member = (await profileResponse.json()).member;
    return uuid(member?.id) ? member.id : null;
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
        if (!/^[a-z0-9-]{1,60}$/.test(body?.packId || '')) {
            return reply(origin, { error: 'Invalid expansion pack' }, 400);
        }

        const memberId = await verifiedMember(req.headers.get('x-wix-token'));
        if (!memberId) return reply(origin, { error: 'Sign in to VentureEmpire first' }, 401);

        const testMode = Deno.env.get('VE_EXPANSION_TEST_MODE') === 'true';
        const testMembers = new Set((Deno.env.get('VE_EXPANSION_TEST_MEMBER_IDS') || '')
            .split(',').map(id => id.trim().toLowerCase()).filter(uuid));
        const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') || '';
        const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const project = testProjectUrl();
        if (!testMode || !testMembers.has(memberId.toLowerCase()) ||
            !stripeKey.startsWith('sk_test_') || !service || !project) {
            return reply(origin, { error: 'Stripe test checkout is not enabled for this account.' }, 403);
        }

        const quoteResponse = await fetch(project + '/rest/v1/rpc/ve_expansion_checkout_price', {
            method: 'POST',
            headers: {
                apikey: service,
                Authorization: 'Bearer ' + service,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ p_pack_id: body.packId }),
            signal: AbortSignal.timeout(12000)
        });
        if (!quoteResponse.ok) return reply(origin, { error: 'Expansion price could not be verified.' }, 503);
        const quote = await quoteResponse.json();
        if (quote?.pack_id !== body.packId || !Number.isSafeInteger(quote.price_minor) ||
            quote.price_minor < 1 || quote.currency !== 'GBP' || quote.purchase_type !== 'one_time') {
            return reply(origin, { error: 'Expansion is not available for test checkout.' }, 400);
        }

        const returnUrl = new URL('/expansions.html', origin);
        returnUrl.searchParams.set('ve-test-checkout', body.packId);
        const form = new URLSearchParams({
            mode: 'payment',
            success_url: new URL('?checkout=success&pack=' + encodeURIComponent(body.packId) +
                '&ve-test-checkout=' + encodeURIComponent(body.packId), returnUrl).href,
            cancel_url: new URL('?checkout=cancelled&pack=' + encodeURIComponent(body.packId) +
                '&ve-test-checkout=' + encodeURIComponent(body.packId), returnUrl).href,
            client_reference_id: memberId,
            'line_items[0][quantity]': '1',
            'line_items[0][price_data][currency]': 'gbp',
            'line_items[0][price_data][unit_amount]': String(quote.price_minor),
            'line_items[0][price_data][product_data][name]': quote.name,
            'metadata[member_id]': memberId,
            'metadata[pack_id]': body.packId
        });
        const sessionResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
                Authorization: 'Bearer ' + stripeKey,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: form,
            signal: AbortSignal.timeout(15000)
        });
        const session = await sessionResponse.json();
        if (!sessionResponse.ok) return reply(origin, { error: 'Stripe could not start test checkout.' }, 502);
        let checkoutUrl;
        try {
            checkoutUrl = new URL(session.url);
        } catch {
            return reply(origin, { error: 'Stripe returned an invalid checkout URL.' }, 502);
        }
        if (session.mode !== 'payment' || session.livemode !== false ||
            checkoutUrl.protocol !== 'https:' || checkoutUrl.hostname !== 'checkout.stripe.com') {
            return reply(origin, { error: 'Stripe returned an unexpected test session.' }, 502);
        }
        return reply(origin, { url: checkoutUrl.href });
    } catch {
        return reply(origin, { error: 'Test checkout is temporarily unavailable.' }, 503);
    }
});
