'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { webcrypto } = require('node:crypto');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');

test('Stripe webhook signatures require a current HMAC over the untouched payload', async () => {
    const { verifyStripeSignature } = await import(pathToFileURL(path.join(root, 'supabase', 'functions',
        '_shared', 'stripe-signature.mjs')).href);
    const payload = JSON.stringify({ id: 'evt_test123', type: 'payment_intent.succeeded' });
    const secret = 'whsec_test_secret';
    const timestamp = 1800000000;
    const key = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const digest = await webcrypto.subtle.sign('HMAC', key,
        new TextEncoder().encode(`${timestamp}.${payload}`));
    const signature = Buffer.from(digest).toString('hex');
    const header = `t=${timestamp},v1=${signature}`;
    const options = { cryptoApi: webcrypto, nowSeconds: timestamp };

    assert.equal(await verifyStripeSignature(payload, header, secret, options), true);
    assert.equal(await verifyStripeSignature(payload + ' ', header, secret, options), false);
    assert.equal(await verifyStripeSignature(payload, header, secret,
        { ...options, nowSeconds: timestamp + 301 }), false);
    assert.equal(await verifyStripeSignature(payload, `t=${timestamp},v1=invalid`, secret, options), false);
});

test('Stripe Checkout is test-only, server-priced and allowlisted; webhook grants temporary access', () => {
    const checkout = fs.readFileSync(path.join(root, 'supabase', 'functions',
        've-expansion-checkout', 'index.js'), 'utf8');
    const webhook = fs.readFileSync(path.join(root, 'supabase', 'functions',
        've-stripe-webhook', 'index.js'), 'utf8');
    const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations',
        '20261224020000_ventureempire_stripe_test_checkout.sql'), 'utf8');
    const purchaseGrant = migration.slice(migration.indexOf('create or replace function public.ve_expansion_record_test_purchase'));
    const checkoutUi = fs.readFileSync(path.join(root, 'expansion-checkout.js'), 'utf8');
    const checkoutConfig = fs.readFileSync(path.join(root, 'expansion-checkout-config.js'), 'utf8');

    assert.match(checkout, /startsWith\('sk_test_'\)/);
    assert.match(checkout, /VE_EXPANSION_TEST_MEMBER_IDS/);
    assert.match(checkout, /ve_expansion_checkout_price/);
    assert.match(checkout, /quote\.price_minor/);
    assert.match(checkout, /session\.livemode !== false/);
    assert.match(checkout, /vclrpbebqwdogtkhhxzi\.supabase\.co/);
    assert.match(webhook, /verifyStripeSignature/);
    assert.match(webhook, /event\.livemode !== false/);
    assert.match(webhook, /ve_expansion_record_test_purchase/);
    assert.match(webhook, /vclrpbebqwdogtkhhxzi\.supabase\.co/);
    assert.match(migration, /now\(\) \+ interval '24 hours'/);
    assert.match(migration, /on conflict do nothing/);
    assert.match(migration, /revoke all on function public\.ve_expansion_record_test_purchase[\s\S]*from public, anon, authenticated/);
    assert.match(purchaseGrant, /insert into ve_private\.expansion_test_grants/);
    assert.doesNotMatch(purchaseGrant, /expansion_ownerships/);
    assert.match(checkoutUi, /checkout\.hostname !== 'checkout\.stripe\.com'/);
    assert.match(checkoutConfig, /supabaseUrl: ''/);
});
