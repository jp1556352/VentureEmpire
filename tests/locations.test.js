'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');
const api = sim.strategyAPI;
const reload = game => sim.migrate(JSON.parse(JSON.stringify(game)));
const fixed = () => 0.5;

function start(money = 1200000) {
    return sim.migrate({ name: 'Orbit', industry: 'Technology', cities: ['Amesbury'], money, products: [] });
}

function launch(game, name) {
    assert.ok(sim.launch(game, { name, category: 'Other', description: 'Test', developmentCost: 1000, unitCost: 10, price: 40 }));
}

test('locked sites, duplicate openings, invalid swaps and invalid transfers leave the game untouched', () => {
    const g = start(499999.99);
    const locked = reload(g);
    assert.equal(sim.locationsUnlocked(g), false);
    assert.equal(sim.expand(g, 'Leeds'), false);
    assert.equal(sim.transfer(g, 'deposit', 1), false);
    assert.equal(api.enterCountry(g, 0), false);
    assert.deepEqual(g, locked);
    g.money = 500000;
    assert.ok(sim.expand(g, 'Leeds'));
    assert.equal(g.activeLocation, 'Amesbury');
    assert.equal(g.money, 488000);
    const opened = reload(g);
    assert.equal(sim.expand(g, 'Leeds'), false);
    for (const target of ['Amesbury', 'London', 'Ireland', 'constructor', '', null]) {
        assert.equal(sim.swapLocation(g, target), false);
    }
    for (const n of [0, -1, 0.001, 488000.01, Infinity, NaN, '100']) {
        assert.equal(sim.transfer(g, 'deposit', n), false);
    }
    assert.equal(sim.transfer(g, 'withdraw', 0.01), false);
    assert.equal(sim.transfer(g, 'Leeds', 500), false);
    assert.deepEqual(g, opened);
});

test('moving cash through the shared pot preserves valuation, profit and local accounts to the penny', () => {
    const g = start();
    launch(g, 'HQ range');
    assert.ok(sim.expand(g, 'Leeds'));
    assert.ok(api.enterCountry(g, 0));
    const value = sim.valueOfCompany(g);
    const before = g.money;
    const costs = g.finances.expenses;
    assert.ok(sim.transfer(g, 'deposit', 10000.15));
    assert.equal(g.money, sim.round(before - 10000.15));
    assert.equal(g.finances.expenses, costs);
    assert.equal(g.finances.weekExpenses, costs);
    assert.ok(sim.swapLocation(g, 'Leeds'));
    assert.equal(g.money, 50000);
    assert.equal(g.restrictedCash, 50000);
    assert.equal(g.finances.transactions.length, 1);
    assert.equal(sim.transfer(g, 'withdraw', 10000.16), false);
    assert.ok(sim.transfer(g, 'withdraw', 3000.11));
    assert.equal(g.finances.revenue, 0);
    assert.equal(g.money, 53000.11);
    assert.equal(g.sharedMoney, 7000.04);
    assert.ok(sim.swapLocation(g, 'Ireland'));
    assert.equal(g.money, 50000);
    assert.ok(sim.transfer(g, 'withdraw', 7000.04));
    assert.equal(g.sharedMoney, 0);
    assert.equal(sim.totalCash(g), before + 100000);
    assert.equal(sim.valueOfCompany(g), value);
    assert.deepEqual(reload(g),g);
    assert.ok(sim.swapLocation(g,'Amesbury'));
    assert.equal(g.products[0].name,'HQ range');
    assert.equal(g.finances.transactions[0].amount,-10000.15);
});

test('only the current location can modify its team, stock, products, supplier, interviews and contracts', () => {
    const g = start();
    launch(g, 'HQ only');
    assert.ok(sim.expand(g, 'Leeds'));
    assert.ok(sim.transfer(g, 'deposit', 50000));
    assert.ok(sim.hire(g, 'HQ colleague', 'Sales', 450));
    assert.ok(sim.growWarehouse(g));
    assert.ok(sim.campaign(g, 'Local ads', 'Search advertising', 100));
    const p = g.products[0], e = g.employees[0];
    assert.ok(api.chooseSupplier(g, 1));
    assert.ok(api.interview(g, 'Sales'));
    assert.ok(api.bid(g, 0, p.id));
    assert.ok(api.orderSupply(g, p, 30));
    assert.ok(sim.manufacture(g,p,25));
    assert.ok(sim.research(g,p));
    assert.ok(sim.borrow(g,{amount:5000,weeks:12,purpose:'Delivery'}));
    assert.ok(sim.swapLocation(g, 'Leeds'));
    assert.ok(sim.transfer(g,'withdraw',50000));
    assert.equal(g.loan,null);
    assert.equal(sim.borrow(g,{amount:15000,weeks:24,purpose:'Delivery'}),false);
    assert.equal(sim.payOff(g),false);
    assert.equal(g.warehouses,0);
    assert.equal(g.strategy.supplier,0);
    for (const items of [g.employees,g.campaigns,g.strategy.orders,g.strategy.interviews,g.strategy.contracts]) {
        assert.deepEqual(items, []);
    }
    assert.equal(sim.train(g,e),false);
    assert.equal(sim.manufacture(g,p,100),false);
    assert.equal(api.orderSupply(g,p,50),false);
    assert.equal(api.bid(g,0,'unknown-product'),false);
    assert.doesNotMatch(sim.exportCSV(g),/HQ only/);
    assert.deepEqual(g.products.map(x=>[x.name,x.stock,x.developmentCost]),[["HQ only",0,0]]);
    launch(g,'Leeds only');
    assert.ok(sim.hire(g,'Local hire','Marketing',500));
    for (let i = 0; i < 3; i++) sim.advance(g, fixed);
    assert.deepEqual(g.products.map(x=>x.name),["HQ only","Leeds only"]);
    assert.equal(g.lastWeek.wages,500);
    assert.equal(g.lastWeek.principal,0);
    assert.equal(g.loan,null);
    assert.equal(g.strategy.orders.length,0);
    const saved = reload(g);
    assert.ok(sim.swapLocation(saved,'Amesbury'));
    assert.equal(saved.lastWeek.wages,450);
    assert.equal(saved.loan.weeksLeft,9);
    assert.equal(saved.campaigns[0].weeksRemaining,1);
    assert.equal(saved.products[0].tier,1);
    assert.equal(saved.strategy.contracts[0].status,'Completed');
    assert.equal(saved.products[0].stock,30);
    assert.equal(saved.strategy.supplier,1);
    assert.equal(saved.strategy.interviews.length,1);
    assert.equal(saved.warehouses,1);
    assert.doesNotMatch(sim.exportCSV(saved),/Product development: Leeds only/);
    assert.equal(saved.products.find(x=>x.name==="Leeds only").stock,0);
    assert.deepEqual(reload(saved),saved);
});

test('one week applies the same plan with different local conditions and only one company fee', () => {
    const g = start();
    assert.ok(sim.expand(g,'Leeds'));
    assert.ok(sim.transfer(g,'deposit',10000));
    launch(g,'Headphones');
    g.event = 'viral';
    assert.ok(sim.swapLocation(g,'Leeds'));
    assert.ok(sim.transfer(g,'withdraw',10000));
    launch(g,'Speakers');
    g.event = 'slowdown';
    const local = sim.advance(g,fixed,'sale');
    assert.equal(g.week,2);
    assert.ok(local.news.some(n=>n.includes('Economic slowdown')));
    assert.equal(local.revenue,local.sold*36);
    assert.ok(local.sold > 0);
    const event = g.event;
    assert.ok(sim.swapLocation(g,'Amesbury'));
    assert.equal(g.week,2);
    assert.notEqual(g.event,event);
    assert.ok(g.lastWeek.news.some(n=>n.includes('Going viral')));
    assert.ok(g.lastWeek.sold > local.sold);
    assert.equal(g.lastWeek.revenue,g.lastWeek.sold*36);
    assert.equal(g.products[0].price,40);
    assert.equal(g.history.length,1);
    assert.deepEqual(reload(g),g);

    const paid = start();
    assert.ok(sim.expand(paid,'Leeds'));
    launch(paid,'Headphones');
    assert.ok(sim.swapLocation(paid,'Leeds'));
    assert.equal(paid.restrictedCash,50000);
    // Simulate an exhausted grant to test an unaffordable shared plan.
    paid.money = paid.restrictedCash = 0;
    const before = reload(paid);
    assert.equal(sim.advance(paid,fixed,'outreach'),null);
    assert.deepEqual(paid,before);
    assert.ok(sim.swapLocation(paid,'Amesbury'));
    assert.ok(sim.advance(paid,fixed,'outreach'));
    assert.equal(paid.finances.transactions.filter(t=>t.description==='Host a launch event').length,1);
    assert.ok(sim.swapLocation(paid,'Leeds'));
    assert.ok(paid.lastWeek.news.some(n=>n.includes('launch event')));
    assert.equal(paid.finances.transactions.filter(t=>t.description==='Host a launch event').length,0);
    assert.equal(paid.money,paid.finances.transactions.reduce((sum,t)=>sum+t.amount,0)-50000);
});

test('all 30 locations get distinct events, one shared calendar and stable reloads', () => {
    const g = start(5000000);
    for (const city of sim.ukCities.slice(1)) assert.ok(sim.expand(g,city));
    for (const i of api.countries.keys()) assert.ok(api.enterCountry(g,i));
    const names = sim.locationNames(g);
    assert.equal(names.length,30);
    for (let i = 0; i < 8; i++) {
        assert.equal(new Set([g.event, ...Object.values(g.otherLocations).map(site=>site.event)]).size, names.length);
        assert.ok(sim.swapLocation(g,names[i+1]));
        assert.ok(sim.advance(g,fixed));
        assert.equal(g.week,i+2);
        for (const site of [g,...Object.values(g.otherLocations)]) {
            assert.equal(site.lastWeek.week,i+1);
            assert.equal(site.history.length,i+1);
        }
        assert.deepEqual(reload(g),g);
    }
});

test('a local deficit cannot drain other pots and bankruptcy uses combined cash', () => {
    const g = start(500000);
    assert.ok(sim.expand(g, 'Leeds'));
    assert.ok(sim.transfer(g,'deposit',488000));
    assert.ok(sim.swapLocation(g,'Leeds'));
    assert.ok(sim.launch(g,{name:'Development',category:'Other',description:'Test',developmentCost:50000,unitCost:10,price:40}));
    g.products[0].active=false;
    g.otherLocations.Amesbury.products[0].active=false;
    assert.ok(sim.hire(g,'Sam','Sales',450));
    for (let i=0;i<3;i++) sim.advance(g,fixed);
    assert.equal(g.money,-1350);
    assert.equal(g.sharedMoney,488000);
    assert.equal(g.deficitWeeks,0);
    assert.ok(sim.transfer(g,'withdraw',1350));
    assert.equal(g.money,0);
    g.sharedMoney=1;
    for (let i=0;i<3;i++) sim.advance(g,fixed);
    assert.equal(g.bankrupt,true);
    assert.equal(sim.advance(g,fixed),null);
    assert.equal(sim.transfer(g,'withdraw',1),false);
    assert.ok(sim.swapLocation(g,'Amesbury'));
    assert.equal(g.bankrupt,true);
    assert.deepEqual(reload(g),g);
});

test('Antarctica operations require the £1m unlock and verified pack access', () => {
    const g=start(1000000);
    assert.equal(sim.antarcticaCities.length,12);
    assert.equal(sim.strategyAPI.enterAntarcticaCity(g,'mcmurdo',false),false);
    assert.ok(sim.strategyAPI.enterAntarcticaCity(g,'mcmurdo',true));
    assert.equal(g.strategy.antarcticaCities[0],'mcmurdo');
    assert.equal(sim.strategyAPI.antarcticaContract(g,'Polar supply contract',25000,100,80,6),false);
    assert.ok(sim.swapLocation(g,'McMurdo'));
    assert.ok(sim.strategyAPI.antarcticaContract(g,'Polar supply contract',25000,100,80,6));
    assert.equal(g.strategy.antarctica.contracts[0].status,'Active');
    assert.equal(g.activeLocation,'McMurdo');
    assert.deepEqual(reload(g),g);
});

test('Oceania markets require the £1m unlock and verified pack access', () => {
    const g=start(1000000);
    assert.equal(sim.oceaniaCities.length,13);
    assert.equal(sim.strategyAPI.enterOceaniaCity(g,'sydney',false),false);
    assert.ok(sim.strategyAPI.enterOceaniaCity(g,'sydney',true));
    assert.equal(g.strategy.oceaniaCities[0],'sydney');
    assert.ok(sim.swapLocation(g,'Sydney'));
    assert.equal(g.activeLocation,'Sydney');
    assert.equal(g.money,50000);
    assert.deepEqual(reload(g),g);
});

test('Africa markets require the £1m unlock and verified pack access', () => {
    const g = start(1000000);
    assert.equal(sim.africaCities.length, 16);
    assert.equal(sim.strategyAPI.enterAfricaCity(g, 'lagos', false), false);
    assert.ok(sim.strategyAPI.enterAfricaCity(g, 'lagos', true));
    assert.equal(g.strategy.africaCities[0], 'lagos');
    assert.ok(sim.swapLocation(g, 'Lagos'));
    assert.equal(g.activeLocation, 'Lagos');
    assert.equal(g.money, 50000);
    assert.deepEqual(reload(g), g);
});

test('South America markets require the £1m unlock and verified pack access', () => {
    const g = start(500000);
    assert.equal(sim.overseasUnlocked(g), false);
    assert.equal(sim.strategyAPI.enterSouthAmericaCity(g, 'sao-paulo', true), false);
    g.money = 1000000;
    assert.equal(sim.overseasUnlocked(g), true);
    assert.equal(sim.strategyAPI.enterSouthAmericaCity(g, 'sao-paulo', false), false);
    assert.equal(sim.southAmericaCities.length, 12);
    assert.ok(sim.strategyAPI.enterSouthAmericaCity(g, 'sao-paulo', true));
    assert.equal(g.strategy.southAmericaCities[0], 'sao-paulo');
    assert.ok(g.otherLocations['south-america:sao-paulo']);
    assert.ok(sim.swapLocation(g, 'São Paulo'));
    assert.equal(g.activeLocation, 'São Paulo');
    assert.equal(g.money, 50000);
    assert.equal(sim.taxRate(g), 16.2);
    assert.deepEqual(reload(g), g);
});

test('older saves keep assets at HQ and let players visit paid locations below the new unlocks', () => {
    const legacy = {products:[{name:'One',price:42,stock:15,stockValue:150}],money:8000,
        cities:['Amesbury','London'],expansions:1,strategy:{countries:['Australia']}};
    const g=sim.migrate(legacy);
    assert.equal(g.activeLocation,'Amesbury');
    assert.equal(g.sharedMoney,0);
    assert.deepEqual(sim.migrate(legacy),g);
    for(const name of ['London','Australia']) {
        assert.ok(sim.swapLocation(g,name));
        assert.equal(g.money,0);
        assert.deepEqual(g.finances.transactions,[]);
        assert.deepEqual(g.products.map(x=>[x.name,x.stock,x.stockValue]),[["One",0,0]]);
        assert.equal(sim.expand(g,'Glasgow'),false);
    }
    assert.ok(sim.swapLocation(g,'Amesbury'));
    assert.equal(g.money,8000);
    assert.equal(g.products[0].stock,15);
    assert.equal(sim.totalCash(g),8000);
});

test('Europe locations preserve distinct city records, shared currency quotes and local branch rules', () => {
    const locked = start(999999.99);
    assert.equal(api.enterEuropeCity(locked, 'paris', true), false);
    const unsigned = start(2000000);
    assert.equal(api.enterEuropeCity(unsigned, 'paris'), false);

    const g = start(2000000);
    g.strategy.exchangeRates = api.rollExchangeRates(() => 0);
    const franceIndex = api.countries.findIndex(country => country.name === 'France');
    assert.ok(api.enterCountry(g, franceIndex));
    assert.ok(api.enterEuropeCity(g, 'paris', true));
    assert.ok(sim.swapLocation(g, 'Paris'));
    assert.equal(g.locationName, 'Paris');
    assert.equal(g.money, 50000);
    assert.equal(g.restrictedCash, 50000);

    const parisTax = sim.taxRate(g);
    assert.ok(sim.hire(g, 'Paris hire', 'Sales', 500));
    assert.ok(sim.swapLocation(g, 'Amesbury'));
    assert.ok(api.enterEuropeCity(g, 'madrid', true));
    assert.ok(sim.swapLocation(g, 'Madrid'));
    const madridTax = sim.taxRate(g);
    assert.notEqual(parisTax, madridTax);
    assert.ok(sim.hire(g, 'Madrid hire', 'Sales', 500));

    assert.ok(sim.swapLocation(g, 'Amesbury'));
    for (const city of sim.europeCities) {
        if (!g.strategy.europeCities.includes(city.id)) assert.ok(api.enterEuropeCity(g, city.id, true));
        if (city.currency === 'EUR') {
            assert.equal(api.marketQuote(g, { currency: city.currency, localCost: city.entryFee }).rate,
                g.strategy.exchangeRates.EUR);
        }
        const branch = sim.locationStateFor(g, city.name);
        assert.equal(branch.restrictedCash, 50000);
        assert.equal(new Set(branch.competitors.map(rival => rival.name)).size, 3);
    }
    sim.advance(g, fixed);
    assert.equal(sim.locationStateFor(g, 'Paris').lastWeek.wages, 625);
    assert.equal(sim.locationStateFor(g, 'Madrid').lastWeek.wages, 440);

    const saved = reload(g);
    assert.ok(saved.strategy.europeCities.includes('paris'));
    assert.ok(saved.strategy.europeCities.includes('stockholm'));
    assert.ok(sim.locationNames(saved).includes('France'));
    assert.ok(sim.locationNames(saved).includes('Paris'));
    assert.equal(sim.locationStateFor(saved, 'Paris').locationName, 'Paris');
    assert.deepEqual(reload(saved), saved);
});

