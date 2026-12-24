export async function verifyStripeSignature(payload, header, secret, {
    cryptoApi = globalThis.crypto,
    nowSeconds = Math.floor(Date.now() / 1000),
    toleranceSeconds = 300
} = {}) {
    if (!secret) throw new Error('Stripe webhook secret is required.');
    if (!cryptoApi?.subtle) throw new Error('Web Crypto is unavailable.');
    if (typeof payload !== 'string' || typeof header !== 'string') return false;

    const fields = header.split(',').map(part => part.trim().split('=', 2));
    const timestamps = fields.filter(([key]) => key === 't').map(([, value]) => value);
    const signatures = fields.filter(([key]) => key === 'v1').map(([, value]) => value);
    if (timestamps.length !== 1 || !/^\d+$/.test(timestamps[0]) || !signatures.length) return false;

    const timestamp = Number(timestamps[0]);
    if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

    const key = await cryptoApi.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const expected = new Uint8Array(await cryptoApi.subtle.sign(
        'HMAC',
        key,
        new TextEncoder().encode(`${timestamp}.${payload}`)
    ));

    return signatures.some(signature => {
        if (!/^[\da-f]{64}$/i.test(signature)) return false;
        let difference = 0;
        for (let index = 0; index < expected.length; index++) {
            difference |= expected[index] ^ Number.parseInt(signature.slice(index * 2, index * 2 + 2), 16);
        }
        return difference === 0;
    });
}
