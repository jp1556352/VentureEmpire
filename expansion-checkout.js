'use strict';

(() => {
    const card = document.querySelector('[data-pack-id="europe"]');
    if (!card) return;

    const query = new URLSearchParams(location.search);
    const localHost = ['localhost', '127.0.0.1'].includes(location.hostname);
    const testEnabled = localHost && query.get('ve-test-checkout') === 'europe';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary-button';
    button.textContent = 'Stripe test checkout · no real charge';
    button.hidden = !testEnabled;
    const status = document.createElement('p');
    status.className = 'pack-state';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.id = 'stripeTestCheckoutStatus';
    status.hidden = !testEnabled;
    button.setAttribute('aria-describedby', status.id);
    card.append(button, status);
    if (!testEnabled) return;

    if (query.get('checkout') === 'success') {
        status.textContent = 'Stripe returned after test checkout. Access is granted only after the signed webhook confirms payment.';
    } else if (query.get('checkout') === 'cancelled') {
        status.textContent = 'Test checkout was cancelled. No payment was made.';
    } else {
        status.textContent = 'Test mode only. Sign in with an allowlisted development account; no real charge will be made.';
    }

    button.addEventListener('click', async () => {
        button.disabled = true;
        status.textContent = 'Verifying your account and creating a Stripe test session…';
        try {
            const api = await import('./js/wix/client.js');
            if (api.loadTokens()?.role !== 'member') throw new Error('Sign in to VentureEmpire first.');
            const token = await api.accessToken();
            if (api.loadTokens()?.role !== 'member') throw new Error('Your sign-in expired. Sign in again.');

            const config = globalThis.VentureEmpireExpansionConfig;
            const base = typeof config?.supabaseUrl === 'string' ? config.supabaseUrl.replace(/\/+$/, '') : '';
            const publicKey = typeof config?.publishableKey === 'string' ? config.publishableKey : '';
            if (!base || !publicKey) throw new Error('Configure a non-production Supabase test project first.');
            const backend = new URL(base);
            if (backend.hostname === 'vclrpbebqwdogtkhhxzi.supabase.co' ||
                (backend.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(backend.hostname))) {
                throw new Error('Use a local or non-production Supabase project for testing.');
            }
            const response = await fetch(base + '/functions/v1/ve-expansion-checkout', {
                method: 'POST',
                headers: {
                    apikey: publicKey,
                    'Content-Type': 'application/json',
                    'x-wix-token': token
                },
                body: JSON.stringify({ packId: 'europe' }),
                signal: AbortSignal.timeout(20000)
            });
            const result = await response.json();
            if (!response.ok || result.error) throw new Error(result.error || 'Stripe test checkout could not start.');
            const checkout = new URL(result.url);
            if (checkout.protocol !== 'https:' || checkout.hostname !== 'checkout.stripe.com') {
                throw new Error('Stripe returned an unexpected checkout address.');
            }
            location.assign(checkout.href);
        } catch (error) {
            status.textContent = error?.message || 'Stripe test checkout is unavailable.';
            button.disabled = false;
        }
    });
})();

(() => {
    const card = document.querySelector('[data-pack-id="asia"]');
    if (!card) return;
    const query = new URLSearchParams(location.search);
    const localHost = ['localhost', '127.0.0.1'].includes(location.hostname);
    const testEnabled = localHost && query.get('ve-test-checkout') === 'asia';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary-button';
    button.textContent = 'Stripe test checkout · no real charge';
    button.hidden = !testEnabled;
    const status = document.createElement('p');
    status.className = 'pack-state';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.id = 'asiaStripeTestCheckoutStatus';
    status.hidden = !testEnabled;
    button.setAttribute('aria-describedby', status.id);
    card.append(button, status);
    if (!testEnabled) return;
    if (query.get('checkout') === 'success') status.textContent = 'Stripe returned after test checkout. Access is granted only after the signed webhook confirms payment.';
    else if (query.get('checkout') === 'cancelled') status.textContent = 'Test checkout was cancelled. No payment was made.';
    else status.textContent = 'Test mode only. Sign in with an allowlisted development account; no real charge will be made.';
    button.addEventListener('click', async () => {
        button.disabled = true;
        status.textContent = 'Verifying your account and creating a Stripe test session…';
        try {
            const api = await import('./js/wix/client.js');
            if (api.loadTokens()?.role !== 'member') throw new Error('Sign in to VentureEmpire first.');
            const token = await api.accessToken();
            if (api.loadTokens()?.role !== 'member') throw new Error('Your sign-in expired. Sign in again.');
            const config = globalThis.VentureEmpireExpansionConfig;
            const base = typeof config?.supabaseUrl === 'string' ? config.supabaseUrl.replace(/\/+$/, '') : '';
            const publicKey = typeof config?.publishableKey === 'string' ? config.publishableKey : '';
            if (!base || !publicKey) throw new Error('Configure a non-production Supabase test project first.');
            const backend = new URL(base);
            if (backend.hostname === 'vclrpbebqwdogtkhhxzi.supabase.co' ||
                (backend.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(backend.hostname))) {
                throw new Error('Use a local or non-production Supabase project for testing.');
            }
            const response = await fetch(base + '/functions/v1/ve-expansion-checkout', {
                method: 'POST',
                headers: { apikey: publicKey, 'Content-Type': 'application/json', 'x-wix-token': token },
                body: JSON.stringify({ packId: 'asia' }),
                signal: AbortSignal.timeout(20000)
            });
            const result = await response.json();
            if (!response.ok || result.error) throw new Error(result.error || 'Stripe test checkout could not start.');
            const checkout = new URL(result.url);
            if (checkout.protocol !== 'https:' || checkout.hostname !== 'checkout.stripe.com') {
                throw new Error('Stripe returned an unexpected checkout address.');
            }
            location.assign(checkout.href);
        } catch (error) {
            status.textContent = error?.message || 'Stripe test checkout is unavailable.';
            button.disabled = false;
        }
    });
})();
