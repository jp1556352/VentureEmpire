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
    function advance(plan = 'standard') {
        click('advance');
        assert.ok(get('dialog').open);
        get('form').onsubmit({ preventDefault() {}, submitter: { value: plan } });
    }
    const go = route => vm.runInContext('navigate(' + JSON.stringify(route) + ')', context);
    const confirm = () => get('form').onsubmit({ preventDefault() {} });
    const game = () => JSON.parse(vm.runInContext('JSON.stringify(game)', context));
    return { screen, get, click, go, form, confirm, game, advance };
}

function createCompany(ui) {
    ui.click('create');
    ui.form('create', { companyName: 'A <b>name</b>', city: 'Amesbury', industry: 'Technology', description: 'Computers' });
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
    assert.equal(pages.length, 10);
    for (const page of pages) {
        ui.go(page);
        assert.match(ui.screen.innerHTML, /<h1 /);
        assert.doesNotMatch(ui.screen.innerHTML, /NaN|undefined|<b>name<|<strong>speaker|\\n/);
    }
    ui.go('competition');
    assert.match(ui.screen.innerHTML, /Northstar Group/);
    assert.match(ui.screen.innerHTML, /A &lt;b&gt;name/);
});

test('controls change only the selected product or employee after confirmation', () => {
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
    ui.advance();
    assert.equal(ui.game().lastWeek.sold, 0);
    ui.go('products');
    ui.click('toggle-product', id);
    ui.go('marketing');
    ui.form('campaign', { campaignName: 'Summer', campaignBudget: 1000, campaignChannel: 'Social media' });
    ui.go('employees');
    ui.form('hire', { employeeName: 'Jo', employeeRole: 'Sales', employeeSalary: 450 });
    ui.advance();
    assert.equal(ui.game().lastWeek.wages, 450);
    assert.equal(ui.game().campaigns[0].weeksRemaining, 3);
    assert.ok(ui.game().lastWeek.sold > 0);
    ui.go('employees');
    ui.click('fire', ui.game().employees[0].id);
    ui.confirm();
    assert.equal(ui.game().employees.length, 0);
    ui.go('business');
    assert.match(ui.screen.innerHTML, /Amesbury/);
    assert.match(ui.screen.innerHTML, /UK expansion unlocks at £500k company value/);
    assert.match(ui.screen.innerHTML, /Overseas expansion unlocks at £1m company value/);
    assert.doesNotMatch(ui.screen.innerHTML, /data-action="expand"/);
    ui.go('achievements');
    assert.match(ui.screen.innerHTML, /£500k valuation to open UK branches/);
    assert.match(ui.screen.innerHTML, /£1m valuation to enter overseas markets/);
});

test('setup requires a city from the UK list and saves the chosen HQ', () => {
    const ui = workspace();
    ui.click('create');
    assert.match(ui.screen.innerHTML, /<option>Amesbury<\/option>/);
    const fields = { companyName:'NovaTech', industry:'Technology', description:'Computers' };
    for (const city of ['', 'Paris']) {
        ui.form('create', {...fields, city});
        assert.equal(ui.game(), null);
        assert.match(ui.get('errorMessage').textContent, /Choose a UK city/);
    }
    ui.form('create', {...fields, city:'Amesbury'});
    assert.deepEqual(ui.game().cities, ['Amesbury']);
});

test('choose a new city, cancel or confirm it, then reload', () => {
    const localStorage = storage();
    localStorage.setItem(realKey, JSON.stringify({ products:[], money:500000, cities:['Amesbury'] }));
    const ui = workspace({localStorage});
    ui.go('business');
    assert.doesNotMatch(ui.screen.innerHTML, /<option>Amesbury<\/option>/);
    ui.get('branchCity').value = 'Manchester';
    ui.click('expand');
    ui.get('cancel').onclick();
    assert.equal(ui.game().expansions, 0);
    ui.click('expand');
    ui.confirm();
    assert.equal(ui.game().expansions, 1);
    assert.deepEqual(workspace({localStorage}).game().cities, ['Amesbury','Manchester']);
    assert.match(ui.screen.innerHTML, /data-action="expand"/);
    assert.doesNotMatch(ui.screen.innerHTML, /<option>Manchester<\/option>/);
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
    ui.advance();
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

test('weekly changes need a choice and cancelling a plan does not spend money or advance time', () => {
    const ui=workspace();
    createCompany(ui);launch(ui);
    const before=ui.game();
    ui.click('advance');
    assert.match(ui.get('dialog').innerHTML,/Run a flash sale/);
    ui.get('cancel').onclick();
    assert.deepEqual(ui.game(),before);
    ui.advance('outreach');
    assert.equal(ui.game().week,2);
    assert.equal(ui.game().history[0].expenses,5250+ui.game().lastWeek.production);
    assert.ok(ui.game().lastWeek.news.some(n=>n.includes('launch event')));
});

test('new controls manufacture stock, develop a product, promote staff, service a loan and show charts', () => {
    const ui=workspace();
    createCompany(ui); launch(ui);
    const id = ui.game().products[0].id;
    ui.click('research',id);ui.confirm();
    ui.go('warehouse');
    ui.form('batch',{batchItem:0,batchSize:50});
    assert.equal(ui.game().products[0].stock,50);
    ui.click('stock-mode',id);
    ui.click('warehouse-upgrade');ui.confirm();
    assert.equal(ui.game().warehouses,1);
    ui.go('employees');
    ui.form('hire',{ employeeName: 'A',employeeRole:'Sales',employeeSalary:450 });
    const employee=ui.game().employees[0].id;
    ui.click('train',employee);ui.confirm();
    ui.click('promote',employee);ui.confirm();
    assert.equal(ui.game().employees[0].level,1);
    ui.go('finances');
    ui.click('borrow','0');ui.confirm();
    assert.equal(ui.game().loan.balance,5000);
    ui.advance('sale');ui.advance();
    ui.go('finances');
    assert.match(ui.screen.innerHTML,/viewBox="0 0 1000 180"/);
    assert.match(ui.screen.innerHTML,/Loan interest/);
    ui.click('payoff');ui.confirm();
    assert.equal(ui.game().loan,null);
    ui.go('achievements');
    assert.match(ui.screen.innerHTML,/Stocked up/);
    assert.equal(ui.game().products[0].tier,1);
});

test('strategy controls render and investments, suppliers and contracts persist', () => {
    const ui=workspace();
    createCompany(ui);launch(ui);
    ui.go('strategy');
    assert.match(ui.screen.innerHTML,/International markets/);
    ui.click('strategy-invest','0');ui.confirm();
    assert.equal(ui.game().strategy.ownership,90);
    ui.click('strategy-supplier','1');ui.confirm();
    ui.form('strategyOrder',{sProduct:0,sQty:25});
    assert.equal(ui.game().strategy.orders[0].quantity,25);
    ui.form('strategyBid',{cProduct:0,cOffer:0,cMarkup:1});
    assert.equal(ui.game().strategy.contracts[0].status,'Active');
    ui.go('strategy');
    assert.match(ui.screen.innerHTML,/Locked until £1m/);
    assert.match(ui.screen.innerHTML,/Reach £1m in company value/);
    assert.match(ui.screen.innerHTML,/data-action="strategy-country" data-id="0" disabled/);
});

test('international expansion controls work at £1m',()=>{
    const localStorage = storage();
    localStorage.setItem(realKey, JSON.stringify({ products:[], money:1000000, cities:['Belfast'] }));
    const ui=workspace({localStorage});
    ui.go('strategy');
    ui.click('strategy-country','0');ui.confirm();
    assert.match(ui.screen.innerHTML,/Market open/);
    assert.doesNotMatch(ui.screen.innerHTML,/Locked until/);
    assert.deepEqual(ui.game().strategy.countries,['Ireland']);
});

test('older companies can label existing locations before unlocking new ones', () => {
    const localStorage = storage();
    localStorage.setItem(realKey, JSON.stringify({ products:[], money:67000, expansions:1 }));
    const ui = workspace({localStorage});
    ui.go('business');
    for (const city of ['Glasgow', 'Amesbury']) {
        ui.get('branchCity').value = city;
        ui.click('name-location');
        ui.confirm();
    }
    assert.doesNotMatch(ui.screen.innerHTML, /data-action="(name-location|expand)"/);
    const saved = workspace({localStorage}).game();
    assert.equal(saved.money, 67000);
    assert.deepEqual(saved.cities, ['Glasgow','Amesbury']);
});

test('international cards and confirmation show the actual GBP quote and local product price', () => {
    const localStorage = storage();
    localStorage.setItem(realKey, JSON.stringify({products:[{name:'One',price:73}], money:10000000,
        cities:['London'], strategy:{exchangeRates:{EUR:0.73,JPY:0.0045}}}));
    const ui=workspace({localStorage});
    ui.go('strategy');
    assert.equal(ui.screen.innerHTML.match(/1 EUR = £0.73/g).length, 2);
    assert.match(ui.screen.innerHTML,/1 JPY = £0.0045/);
    assert.match(ui.screen.innerHTML,/One · €100.00/);
    assert.match(ui.screen.innerHTML,/£15,242.40/);
    ui.click('strategy-country','0');
    assert.match(ui.get('dialog').innerHTML,/£15,242.40/);
    ui.confirm();
    assert.equal(ui.game().money,9984757.60);
    assert.equal(workspace({localStorage}).game().strategy.exchangeRates.EUR,0.73);
});
