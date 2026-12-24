import { verifyStripeSignature } from '../_shared/stripe-signature.mjs';

const reply = (data, status = 200) => new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});
const uuid = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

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

Deno.serve(async req => {
    if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

    const testMode = Deno.env.get('VE_EXPANSION_TEST_MODE') === 'true';
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const project = testProjectUrl();
    if (!testMode || !webhookSecret || !service || !project) {
        return reply({ error: 'Stripe test webhook is not configured.' }, 503);
    }

    try {
        const raw = await req.text();
        if (raw.length > 65536) return reply({ error: 'Webhook payload too large.' }, 413);
        const signature = req.headers.get('stripe-signature');
        if (!await verifyStripeSignature(raw, signature, webhookSecret)) {
            return reply({ error: 'Invalid Stripe signature.' }, 400);
        }

        let event;
        try {
            event = JSON.parse(raw);
        } catch {
            return reply({ error: 'Invalid webhook payload.' }, 400);
        }
        if (!/^evt_[A-Za-z0-9]+$/.test(event?.id || '') || typeof event.type !== 'string') {
            return reply({ error: 'Invalid Stripe event.' }, 400);
        }
        if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
            return reply({ received: true });
        }
        if (event.livemode !== false) return reply({ error: 'Live payments are not enabled.' }, 400);

        const session = event.data?.object;
        if (event.type === 'checkout.session.completed' && session?.payment_status !== 'paid') {
            return reply({ received: true, pending: true });
        }
        const memberId = session?.metadata?.member_id;
        const packId = session?.metadata?.pack_id;
        const sessionId = session?.id;
        const paymentIntentId = typeof session?.payment_intent === 'string' ? session.payment_intent : '';
        if (session?.object !== 'checkout.session' || session.mode !== 'payment' ||
            session.status !== 'complete' || session.payment_status !== 'paid' ||
            !uuid(memberId) || session.client_reference_id !== memberId ||
            !/^[a-z0-9-]{1,60}$/.test(packId || '') || !/^cs_test_[A-Za-z0-9]+$/.test(sessionId || '') ||
            !/^pi_[A-Za-z0-9]+$/.test(paymentIntentId) ||
            !Number.isSafeInteger(session.amount_total) || session.currency !== 'gbp') {
            return reply({ error: 'Stripe test payment details could not be verified.' }, 400);
        }

        const result = await fetch(project + '/rest/v1/rpc/ve_expansion_record_test_purchase', {
            method: 'POST',
            headers: {
                apikey: service,
                Authorization: 'Bearer ' + service,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                p_event_id: event.id,
                p_member: memberId,
                p_pack_id: packId,
                p_checkout_session_id: sessionId,
                p_payment_intent_id: paymentIntentId,
                p_amount_minor: session.amount_total,
                p_currency: session.currency
            }),
            signal: AbortSignal.timeout(12000)
        });
        if (!result.ok) return reply({ error: 'Test payment could not be recorded.' }, 503);
        const recorded = await result.json();
        if (recorded !== true && recorded !== false) {
            return reply({ error: 'Test payment record was not confirmed.' }, 503);
        }
        return reply({ received: true, processed: recorded });
    } catch {
        return reply({ error: 'Stripe webhook could not be processed.' }, 503);
    }
});
