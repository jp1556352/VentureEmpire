'use strict';

// Exercise the shipped scripts and their event handlers with in-memory browser APIs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = source('index.html');
const realKey = 'venturelyBusiness';

function storage() {
    const data = new Map();
    return {
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key)
    };
}

function workspace({ localStorage = storage(), sessionStorage = storage(), practice = false } = {}) {
    const nodes = new Map();
    const get = id => nodes.get(id);
    function create(id) {
        const el = {
            id, value: '', textContent: '', events: {},
            addEventListener(name, fn) { this.events[name] = fn; },
            querySelector: name => get(name), focus() {},
            showModal() { this.open = true; }, close() { this.open = false; },
            set innerHTML(markup) {
                this.markup = markup;
                for (const match of markup.matchAll(/id="([^"]+)"/g)) create(match[1]);
            },
            get innerHTML() { return this.markup; }
        };
        nodes.set(id, el);
        return el;
    }
    for (const match of html.matchAll(/id="([^"]+)"/g)) create(match[1]);
    for (const id of ['h1', 'form', '.sidebar nav']) create(id);
    const location = { hash: '', search: practice ? '?practice=1' : '' };
    const window = { localStorage, sessionStorage, addEventListener() {}, scrollTo() {} };
    const context = vm.createContext({
        URL, Blob, URLSearchParams, location, window, history: { pushState: (_, __, hash) => { location.hash = hash; } },
        document: { getElementById: get, querySelector: get, querySelectorAll: () => [] }
    });
    for (const [, file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]+)?"/g)) {
        vm.runInContext(source(file), context);
    }
    const screen = get('screen');
    function click(action, id) {
        assert.ok(screen.innerHTML.includes('data-action="' + action + '"'), 'Missing button ' + action);
        screen.events.click({ target: { closest: () => ({ dataset: { action, id } }) } });
    }
    function form(name, values) {
        assert.match(screen.innerHTML, new RegExp('id="' + name + '"'));
        for (const [id, value] of Object.entries(values)) get(id).value = String(value);
        screen.events.submit({ preventDefault() {}, target: get(name) });
    }
    const go = route => vm.runInContext('navigate(' + JSON.stringify(route) + ')', context);
    const confirm = () => get('form').onsubmit({ preventDefault() {} });
    const game = () => JSON.parse(vm.runInContext('JSON.stringify(game)', context));
    return { screen, get, click, go, form, confirm, game };
}

function createCompany(ui) {
    ui.click('create');
    ui.form('create', { companyName: 'A <b>name</b>', industry: 'Technology', description: 'Computers' });
}

function launch(ui) {
    ui.form('launch', {
        productName: 'A1', productCategory: 'Electronics', productDescription: '<strong>speaker</strong>',
        developmentCost: 5000, unitCost: 20, sellingPrice: 49
    });
}

test('scripts boot from the HTML, handle company setup, escape user text and render every linked section', () => {
    const ui = workspace();
    createCompany(ui);
    launch(ui);
    assert.match(ui.screen.innerHTML, /&lt;strong&gt;speaker/);
    const pages = [...html.matchAll(/data-page="(\w+)"/g)].map(m => m[1]);
    assert.equal(pages.length, 7);
    for (const page of pages) {
        ui.go(page);
        assert.match(ui.screen.innerHTML, /<h1 /);
        assert.doesNotMatch(ui.screen.innerHTML, /NaN|undefined|<b>name<|<strong>speaker|\\n/);
    }
    ui.go('competition');
    assert.match(ui.screen.innerHTML, /Northstar Group/);
    assert.match(ui.screen.innerHTML, /A &lt;b&gt;name/);
});

test('controls change only the selected product, employee or location after confirmation', () => {
    const ui = workspace();
    createCompany(ui);
    launch(ui);
    const id = ui.game().products[0].id;
    ui.click('edit-price', id);
    ui.get('newPrice').value = '0.001';
    ui.confirm();
    assert.equal(ui.game().products[0].price, 49);
    ui.get('newPrice').value = '45.10';
    ui.confirm();
    assert.equal(ui.game().products[0].price, 45.1);
    ui.click('toggle-product', id);
    ui.click('advance');
    assert.equal(ui.game().lastWeek.sold, 0);
    ui.go('products');
    ui.click('toggle-product', id);
    ui.go('marketing');
    ui.form('campaign', { campaignName: 'Summer', campaignBudget: 1000, campaignChannel: 'Social media' });
    ui.go('employees');
    ui.form('hire', { employeeName: 'Jo', employeeRole: 'Sales', employeeSalary: 450 });
    ui.click('advance');
    assert.equal(ui.game().lastWeek.wages, 450);
    assert.equal(ui.game().campaigns[0].weeksRemaining, 3);
    assert.ok(ui.game().lastWeek.sold > 0);
    ui.go('employees');
    ui.click('fire', ui.game().employees[0].id);
    ui.confirm();
    assert.equal(ui.game().employees.length, 0);
    ui.go('business');
    ui.click('expand');
    ui.get('cancel').onclick();
    assert.equal(ui.game().expansions, 0);
    ui.click('expand');
    ui.confirm();
    assert.equal(ui.game().expansions, 1);
});

test('practice survives a reload but cannot read, replace or reset the normal company', () => {
    const localStorage = storage(), sessionStorage = storage();
    const original = JSON.stringify({ products: [], name: 'Real company' });
    localStorage.setItem(realKey, original);
    const args = { localStorage, sessionStorage, practice: true };
    const ui = workspace(args);
    assert.equal(ui.game(), null);
    createCompany(ui);
    launch(ui);
    const next = workspace(args);
    assert.deepEqual(next.game(), ui.game());
    next.go('business');
    next.click('reset');
    next.get('cancel').onclick();
    assert.ok(next.game());
    next.click('reset');
    next.confirm();
    assert.equal(workspace(args).game(), null);
    assert.equal(localStorage.getItem(realKey), original);
});

test('damaged data is kept until reset and storage failures remain visible', () => {
    const localStorage = storage();
    localStorage.setItem(realKey, '{broken');
    const ui = workspace({ localStorage });
    assert.match(ui.screen.innerHTML, /Save could not be read/);
    assert.equal(localStorage.getItem(realKey), '{broken');
    ui.click('reset');
    ui.confirm();
    assert.equal(localStorage.getItem(realKey), null);
    localStorage.setItem = () => { throw new Error('quota'); };
    createCompany(ui);
    assert.match(ui.get('saveWarning').textContent, /unsaved/);
    assert.equal(ui.get('saveWarning').hidden, false);
});

test('another tab cannot silently overwrite newer progress', () => {
    const localStorage = storage();
    const first = workspace({ localStorage });
    const other = workspace({ localStorage });
    createCompany(first);
    launch(first);
    createCompany(other);
    assert.match(other.get('saveWarning').textContent, /another tab/);
    assert.deepEqual(workspace({ localStorage }).game(), first.game());
});

test('Finances links directly to a CSV of the current save and releases it on navigation', async () => {
    const { resolveObjectURL } = require('node:buffer');
    const ui = workspace();
    createCompany(ui);
    launch(ui);
    ui.click('advance');
    ui.go('finances');
    const link = ui.screen.innerHTML.match(/href="(blob:[^"]+)" download="([^"]+)"/);
    assert.ok(link);
    assert.ok(link[2].endsWith('-transactions.csv'));
    const csv = resolveObjectURL(link[1]);
    assert.equal(csv.type, 'text/csv;charset=utf-8');
    assert.equal(await csv.text(), require('../simulation').exportCSV(ui.game()));
    ui.go('products');
    assert.equal(resolveObjectURL(link[1]), undefined);
});
