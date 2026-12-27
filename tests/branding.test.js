'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('VentureEmpire branding uses the revised logo on browser, app and social surfaces', () => {
    for (const size of [180, 192, 512]) {
        const legacy = fs.readFileSync('icon-' + size + '.png');
        const current = fs.readFileSync('icon-' + size + '-brand2.png');
        assert.deepEqual(legacy, current);
        assert.equal(current.readUInt32BE(16), size);
        assert.equal(current.readUInt32BE(20), size);
    }
    const brand = fs.readFileSync('brand-v2.png');
    assert.deepEqual(brand, fs.readFileSync('brand.png'));
    assert.equal(brand[25], 6, 'transparent RGBA PNG');
    const manifest = JSON.parse(fs.readFileSync('app.webmanifest', 'utf8'));
    assert.deepEqual(manifest.icons.map(i => i.src), ['icon-192-brand2.png', 'icon-512-brand2.png']);
    const shell = fs.readFileSync('sw.js', 'utf8');
    for (const asset of ['app.webmanifest?v=brand2', 'icon-180-brand2.png', ...manifest.icons.map(i => i.src)]) {
        assert.ok(shell.includes(JSON.stringify(asset)), asset);
    }
    for (const path of ['index.html', 'landing.html', 'features.html', 'expansions.html', 'privacy.html']) {
        const html = fs.readFileSync(path, 'utf8');
        assert.match(html, /rel="icon" href="icon-192-brand2\.png"/);
        assert.match(html, /rel="apple-touch-icon" href="icon-180-brand2\.png"/);
        assert.match(html, /property="og:image" content="https:\/\/jp1556352\.github\.io\/VentureEmpire\/brand-v2\.png"/);
        assert.match(html, /name="twitter:image" content="https:\/\/jp1556352\.github\.io\/VentureEmpire\/brand-v2\.png"/);
    }
});
