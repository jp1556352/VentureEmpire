'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');

const fixed = () => 0.5;
const reload = game => sim.migrate(JSON.parse(JSON.stringify(game)));

function company(week, overrides = {}) {
    return sim.migrate({
        name: 'Orbit', industry: 'Food & Drink', cities: ['Amesbury'],
        week, products: [], money: 1000000, ...overrides
    });
}

function launch(game, name, overrides = {}) {
    assert.ok(sim.launch(game, {
        name, category: 'Food & Drink', description: 'Product for sale',
        developmentCost: 500, unitCost: 1, price: 8, ...overrides
    }));
    return game.products.at(-1);
}

test('legacy weeks render in the 52-week calendar and the New Year event reloads once', () => {
    const old = company(105);
    assert.deepEqual(sim.calendarWeek(old.week), { year: 3, week: 1 });
    assert.equal(sim.weekLabel(old.week), 'Year 3, week 1');

    const game = company(52);
    const result = sim.advance(game, () => 0.9);
    assert.equal(result.week, 52);
    assert.equal(game.week, 53);
    assert.equal(sim.weekLabel(game.week), 'Year 2, week 1');
    assert.equal(sim.seasonalEvent(game).name, 'New Year referrals');
    const restored = reload(game);
    assert.deepEqual(sim.seasonalEvent(restored), sim.seasonalEvent(game));
    assert.ok(sim.advance(restored, fixed).news.some(line => line.startsWith('New Year referrals')));
    assert.equal(sim.seasonalEvent(restored), null);
    assert.deepEqual(restored.history.map(row => row.week), [52, 53]);
});

test('Easter triples previous chocolate sales or guarantees 150 orders company-wide', () => {
    const game = company(14);
    assert.ok(sim.expand(game, 'Leeds'));
    const bars = launch(game, 'Bars', { design: { shape: 'Chocolate bar' } });
    bars.lastSold = 10;
    launch(game, 'Plain biscuits');
    assert.ok(sim.swapLocation(game, 'Leeds'));
    game.money = 5000;
    const boxes = launch(game, 'Box of chocolates');
    boxes.lastSold = 20;
    // The catalogue is shared across branches; isolate two active chocolate
    // listings so this verifies the original 30/60 target plus equal top-up.
    game.products.find(p=>p.id===bars.id).active=false;
    game.otherLocations.Amesbury.products.find(p=>p.id===boxes.id).active=false;
    game.week = 15;
    sim.advance(game, fixed);
    assert.equal(boxes.lastSold, 90);
    assert.equal(bars.lastSold, 60);
    assert.equal(bars.lastSold + boxes.lastSold, 150);
    assert.notEqual(game.otherLocations.Amesbury.products[1].lastSold, 150);

    const nextYear = company(66);
    const single = launch(nextYear, 'Chocolate bar');
    single.lastSold = 80;
    nextYear.week = 67;
    assert.equal(sim.advance(nextYear, fixed).sold, 240);
    assert.equal(single.lastSold, 240);

    const warehouse = company(14);
    const limited = launch(warehouse, 'Chocolates');
    assert.ok(sim.manufacture(warehouse, limited, 20));
    limited.stockOnly = true;
    warehouse.week = 15;
    assert.equal(sim.advance(warehouse, fixed).sold, 20);
    assert.equal(limited.missed, 130);
});

test('Black Friday is optional, discounts only trading prices and expires after week 47', () => {
    const game = company(47);
    const product = launch(game, 'Biscuits');
    const reference = reload(game);
    const baseline = sim.advance(reference, fixed);
    const results = sim.advance(game, fixed, 'black-friday-50');
    assert.ok(results.sold > baseline.sold * 2);
    assert.equal(results.revenue, results.sold * 4);
    assert.equal(product.price, 8);
    assert.equal(sim.advance(game, fixed, 'black-friday-50'), null);
    assert.equal(game.week, 48);
    assert.ok(sim.decisions(company(99, { products: [product] })).some(plan => plan.id === 'black-friday-25'));
});

test('Christmas boosts demand on both closing weeks without carrying into New Year', () => {
    const ordinary = company(50);
    launch(ordinary, 'Biscuits');
    const baseline = sim.advance(reload(ordinary), fixed).sold;
    for (const week of [51, 52]) {
        const game = reload({ ...ordinary, week });
        assert.equal(sim.seasonalEvent(game).name, 'Christmas rush');
        assert.ok(sim.advance(game, fixed).sold > baseline);
        assert.equal(sim.seasonalEvent(game).name, week === 51 ? 'Christmas rush' : 'Post-holiday lull');
    }
});

test('tax year summaries close in week 17 and include recorded history at every site', () => {
    const game = company(14);
    assert.ok(sim.expand(game, 'Leeds'));
    launch(game, 'Biscuits');
    while (game.week < 17) sim.advance(game, fixed);
    assert.equal(sim.taxYearReport(game), null);
    sim.advance(game, fixed);
    const first = sim.taxYearReport(game);
    const sites=[game,...Object.values(game.otherLocations)];
    const total=key=>sim.round(sites.reduce((sum,site)=>sum+site.history
        .filter(row=>row.week>=1 && row.week<=17).reduce((n,row)=>n+(row[key]||0),0),0));
    const revenue=total('revenue'),expenses=total('expenses'),tax=total('tax');
    assert.deepEqual(first, {
        start:1,end:17,revenue,expenses,tax,
        beforeTax:sim.round(revenue-expenses+tax),profit:sim.round(revenue-expenses)
    });
    assert.ok(tax>0);
    assert.ok(sim.swapLocation(game, 'Leeds'));
    assert.deepEqual(sim.taxYearReport(reload(game)), first);
    const later = reload({ ...game, week: 70, history: [{ week: 69, revenue: 20, expenses: 5 }] });
    assert.equal(sim.taxYearReport(later).start, 18);
    assert.equal(sim.taxYearReport(later).end, 69);
});

test('the annual purchase freeze blocks paid actions while sales, deliveries and bills continue', () => {
    const game = company(66, { money: 2000000 });
    assert.ok(sim.expand(game, 'Leeds'));
    const product = launch(game, 'Biscuits');
    assert.ok(sim.hire(game, 'Sky', 'Sales', 450));
    assert.ok(sim.borrow(game, { amount: 5000, weeks: 12, purpose: 'Stock' }));
    assert.ok(sim.strategyAPI.chooseSupplier(game, 1));
    assert.ok(sim.strategyAPI.orderSupply(game, product, 10));
    assert.equal(sim.purchasesFrozen(game.week), false);
    sim.advance(game, fixed);

    for (const week of [67, 68, 69]) {
        assert.equal(game.week, week);
        assert.equal(sim.purchasesFrozen(week), true);
        const prior = JSON.stringify(game);
        assert.equal(sim.launch(game, product), false);
        assert.equal(sim.campaign(game, 'Ads', 'Social media', 100), false);
        assert.equal(sim.manufacture(game, product, 5), false);
        assert.equal(sim.growWarehouse(game), false);
        assert.equal(sim.research(game, product), false);
        assert.equal(sim.train(game, game.employees[0]), false);
        assert.equal(sim.expand(game, 'Oxford'), false);
        assert.equal(sim.strategyAPI.enterCountry(game, 0), false);
        assert.equal(sim.strategyAPI.orderSupply(game, product, 1), false);
        assert.equal(sim.strategyAPI.acquire(game, 0), false);
        assert.equal(sim.strategyAPI.interview(game, 'Sales'), false);
        assert.ok(sim.decisions(game).every(plan => !plan.cost));
        assert.equal(sim.advance(game, fixed, 'outreach'), null);
        assert.equal(JSON.stringify(game), prior);
        const result = sim.advance(game, fixed);
        assert.ok(result.sold > 0);
        assert.equal(result.wages, 450);
        assert.ok(result.principal > 0);
        if (week === 68) assert.ok(result.news.some(news => news.includes('Supplier delivered')));
    }
    assert.equal(sim.purchasesFrozen(game.week), false);
    assert.ok(sim.growWarehouse(game));
    assert.ok(sim.taxYearReport(game));
});

test('auto-restock pays the 5% premium, survives reload and pauses during the purchase freeze', () => {
    const game = company(14);
    const product = launch(game, 'Biscuits', { price: 1000 });
    assert.ok(sim.configureRestock(game, product, { threshold: 25, quantity: 25 }));
    assert.equal(sim.configureRestock(game, product, { threshold: -1, quantity: 25 }), false);
    const regular = sim.batchCost(game, product, 25);
    const before = game.money;
    sim.advance(game, fixed);
    assert.equal(game.money, sim.round(before - sim.round(regular * 1.05)));
    assert.equal(product.stockValue, sim.round(regular * 1.05));

    const restored = reload(game);
    assert.deepEqual(restored.products[0].autoRestock, { threshold: 25, quantity: 25 });
    while (restored.week <= 17) sim.advance(restored, fixed);
    const restockEntries = () => restored.finances.transactions.filter(entry => entry.description.includes('auto-restocked'));
    assert.equal(restockEntries().length, 1);
    assert.equal(restored.products[0].stock, 25);
    sim.advance(restored, fixed);
    assert.equal(restockEntries().length, 2);
    assert.equal(restored.products[0].stock, 50);
    assert.ok(sim.configureRestock(restored, restored.products[0], null));
    assert.equal(reload(restored).products[0].autoRestock, null);
});

test('an auto-restock only uses its branch’s cash and skips an unaffordable batch', () => {
    const game = company(18);
    assert.ok(sim.expand(game, 'Leeds'));
    assert.ok(sim.swapLocation(game, 'Leeds'));
    game.money = 500;
    const product = launch(game, 'Biscuits', { price: 1000 });
    assert.ok(sim.configureRestock(game, product, { threshold: 0, quantity: 25 }));
    assert.ok(sim.swapLocation(game, 'Amesbury'));
    const before = game.money;
    sim.advance(game, fixed);
    assert.equal(game.money, before);
    assert.equal(game.otherLocations.Leeds.money, 0);
    assert.equal(game.otherLocations.Leeds.products[0].stock, 0);
    assert.ok(game.otherLocations.Leeds.lastWeek.news.some(news => news.includes('auto-restock skipped')));
});

test('loan offers change with the four-week economic cycle while accepted quotes stay fixed', () => {
    const game = company(3);
    assert.equal(sim.loanQuote(5000, 12, game).rate, 0.10);
    sim.advance(game, () => 0.9);
    assert.equal(sim.loanQuote(5000, 12, game).rate, 0.10);
    sim.advance(game, () => 0.9);
    assert.equal(sim.loanQuote(5000, 12, game).rate, 0.08);
    assert.ok(sim.borrow(game, { amount: 10000, weeks: 12, purpose: 'Buy stock' }));
    assert.equal(game.loan.rate, 0.13);
    while (game.week <= 8) sim.advance(game, () => 0.1);
    assert.equal(sim.loanQuote(10000, 12, game).rate, 0.17);
    assert.equal(reload(game).loan.rate, 0.13);
    assert.equal(reload(game).loan.interestLeft, game.loan.interestLeft);
});

test('a branch flash sale charges £20k for one branch and can only appear once per year', () => {
    const game = company(20, { cities: ['Amesbury', 'Leeds', 'Oxford'], expansions: 2 });
    assert.equal(sim.expansionCost(game), 28000);
    sim.advance(game, () => 0.9);
    assert.equal(sim.branchSaleActive(game), false);
    sim.advance(game, () => 0.1);
    const restored = reload(game);
    assert.ok(sim.branchSaleActive(restored));
    assert.equal(sim.expansionCost(restored), 20000);
    const cash = restored.money;
    const offered=restored.branchSaleCity;
    assert.ok(offered);
    const wrong=sim.ukCities.find(city=>city!==offered && !restored.cities.includes(city));
    assert.equal(sim.expand(restored,wrong),false);
    assert.equal(restored.money,cash);
    assert.ok(sim.expand(restored,offered));
    assert.equal(cash - restored.money, 20000);
    assert.equal(sim.expansionCost(restored), 36000);
    assert.equal(sim.branchSaleActive(reload(restored)), false);
    while (restored.week <= 52) {
        assert.equal(sim.branchSaleActive(restored), false);
        sim.advance(restored, () => 0.1);
    }
    assert.ok(sim.branchSaleActive(restored));

    const starter = company(20);
    sim.advance(starter, () => 0);
    assert.equal(sim.expansionCost(starter), 12000);
    assert.equal(sim.branchSaleActive(starter), false);
});
