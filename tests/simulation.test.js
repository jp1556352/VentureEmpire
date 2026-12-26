'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation.js');
const fixed = () => 0.5;

function start() {
    return sim.migrate({ name: 'One', industry: 'Technology', description: 'Devices', products: [] });
}
function product(changes = {}) {
    return { name: 'A', category: 'Electronics', description: 'Speaker', price: 49, unitCost: 20, developmentCost: 5000, ...changes };
}
function trading() {
    const game = start();
    assert.ok(sim.launch(game, product()));
    return game;
}
function reload(game) {
    return sim.migrate(JSON.parse(JSON.stringify(game)));
}
function checkBalance(game) {
    assert.equal(game.money, sim.round(50000 + game.finances.revenue - game.finances.expenses));
    assert.equal(game.finances.revenue, sim.round(game.products.reduce((s, p) => s + p.revenue, 0)));
}

test('original saves keep cash, descriptions and reputation and recover development costs only once', () => {
    const old = { name: 'Old company', industry: 'Retail', products: [product({ unitCost: undefined })], money: 45000, reputation: 5 };
    const game = sim.migrate(old);
    assert.equal(game.money, old.money);
    assert.equal(game.reputation, 5);
    assert.equal(game.products[0].unitCost, 19.6);
    assert.equal(game.products[0].description, 'Speaker');
    assert.equal(game.finances.expenses, 5000);
    assert.equal(game.finances.revenue, 0);
    assert.equal(game.finances.transactions.length, 2);
    assert.deepEqual(reload(game), game);
    checkBalance(game);
});

test('0.2 saves retain staff, ledger, paused products and remaining campaign weeks', () => {
    const game = trading();
    sim.hire(game, 'Skye', 'Sales', 450);
    sim.campaign(game, 'Summer', 'Social media', 1000);
    sim.advance(game, fixed);
    game.products[0].active = false;
    delete game.expansions;
    delete game.competitors;
    delete game.lastWeek;
    const converted = reload(game);
    assert.equal(converted.expansions, 0);
    assert.equal(converted.competitors.length, 3);
    assert.deepEqual(converted.finances, game.finances);
    assert.deepEqual(converted.employees, game.employees);
    assert.equal(converted.campaigns[0].weeksRemaining, 3);
    assert.equal(sim.advance(converted, fixed).sold, 0);
    checkBalance(converted);
});

test('product launches change valuation, charge once and award no reputation', () => {
    const game = start();
    assert.equal(sim.valueOfCompany(game), 50000);
    for (let i = 0; i < 10; i++) assert.ok(sim.launch(game, product({ developmentCost: 100 })));
    assert.equal(game.reputation, 0);
    assert.equal(sim.valueOfCompany(game), 49500);
    assert.equal(game.money, 49000);
    assert.equal(game.finances.revenue, 0);
    checkBalance(game);
});

test('invalid amounts and overspending never mutate the game', () => {
    const game = start();
    for (const n of [NaN, Infinity, -1, 0, 0.001, 1000001]) {
        for (const key of ['price', 'unitCost', 'developmentCost']) {
            assert.equal(sim.launch(game, product({ [key]: n })), false);
        }
        assert.equal(sim.campaign(game, 'test', 'Social media', n), false);
        assert.equal(sim.hire(game, 'A', 'Sales', n), false);
    }
    assert.equal(sim.launch(game, product({ developmentCost: 50001 })), false);
    assert.equal(sim.campaign(game, 'Test', 'Social media', 50001), false);
    assert.equal(sim.hire(game, '', 'Sales', 100), false);
    assert.deepEqual(game, start());
});

test('sales, production costs, wages and trading results balance to the penny', () => {
    const game = trading();
    sim.hire(game, 'Lee', 'Sales', 433.21);
    game.products[0].price = 48.99;
    const week = sim.advance(game, fixed);
    assert.ok(week.sold > 0);
    assert.equal(week.revenue, sim.round(week.sold * 48.99));
    assert.equal(week.production, week.sold * 20);
    assert.equal(week.wages, 433.21);
    assert.equal(game.week, 2);
    assert.ok(game.reputation > 0 && game.reputation <= 2);
    assert.deepEqual(reload(game), game);
    checkBalance(game);
});

test('pausing stops sales and reputation gains while payroll and rivals continue', () => {
    const game = trading();
    game.products[0].active = false;
    sim.hire(game, 'Jo', 'Sales', 450);
    const week = sim.advance(game, fixed);
    assert.equal(week.sold, 0);
    assert.equal(game.reputation, 0);
    assert.equal(game.money, 44550);
    assert.ok(game.competitors.every(r => r.unitsSold && r.revenue));
    game.products[0].active = true;
    assert.ok(sim.advance(game, fixed).sold > 0);
    checkBalance(game);
});

test('pricing changes demand and a million-pound listing cannot print cash', () => {
    const game = trading();
    const normal = sim.advance(reload(game), fixed).sold;
    game.products[0].price = 25;
    assert.ok(sim.advance(reload(game), fixed).sold > normal);
    game.products[0].price = 1000000;
    assert.equal(sim.advance(game, fixed).sold, 0);
    assert.equal(game.money, 45000);
});

test('each marketing channel runs exactly four weeks and charges once', () => {
    for (const channel of Object.keys(sim.channels)) {
        const game = trading();
        assert.ok(sim.campaign(game, 'Campaign', channel, 1000, 'Theo Park'));
        assert.equal(game.money, 44000);
        for (let i = 1; i <= 5; i++) {
            const baseline = reload(game);
            baseline.campaigns = [];
            const sales = sim.advance(game, fixed).sold;
            const organic = sim.advance(baseline, fixed).sold;
            if (i <= 4) assert.ok(sales > organic);
            else assert.equal(sales, organic);
            assert.equal(game.campaigns[0].weeksRemaining, Math.max(0, 4 - i));
            assert.equal(game.finances.transactions.filter(t => t.description.startsWith('Marketing')).length, 1);
            checkBalance(game);
        }
    }
});

test('staff roles benefit the relevant activity and removal stops payroll', () => {
    for (const [role, salary] of Object.entries(sim.salaries)) {
        const game = trading();
        if (role === 'Management') sim.hire(game, 'Sales colleague', 'Sales', 450);
        if (role === 'Marketing') sim.campaign(game, 'Advert', 'Local promotion', 1000);
        const baseline = sim.advance(reload(game), fixed);
        assert.ok(sim.hire(game, 'Jo', role, salary));
        const week = sim.advance(game, fixed);
        assert.equal(week.wages, salary + (role === 'Management' ? 450 : 0));
        if (['Operations','Procurement'].includes(role)) assert.ok(week.production < baseline.production);
        else if (role === 'Public relations') assert.ok(week.reputationChange > baseline.reputationChange);
        else if (role === 'Human resources') assert.equal(game.employees[0].morale,79);
        else if (role === 'Logistics') assert.equal(sim.deliveryWeeks(game,sim.strategyAPI.suppliers[1]),2);
        else if (role === 'Customer support') {
            const without = reload(game);
            without.employees = [];
            assert.ok(sim.advance(game, fixed).sold > sim.advance(without, fixed).sold);
        } else assert.ok(week.sold > baseline.sold);
        game.employees = [];
        assert.equal(sim.advance(game, fixed).wages, 0);
        checkBalance(game);
    }
});

test('expansion charges the displayed amount, increases demand, persists and rejects overspending', () => {
    const game = trading();
    assert.ok(sim.nameLocation(game, 'London'));
    game.awards.uk = 1;
    assert.equal(sim.expansionCost(game), 12000);
    const base = sim.advance(reload(game), fixed).sold;
    assert.ok(sim.expand(game, 'Leeds'));
    assert.equal(game.money, 33000);
    assert.equal(sim.expansionCost(game), 20000);
    assert.ok(sim.advance(game, fixed).sold > base);
    assert.ok(sim.expand(game, 'Amesbury'));
    const before = reload(game);
    assert.equal(sim.expand(game, 'Glasgow'), false);
    assert.deepEqual(game, before);
    checkBalance(game);
});

test('rivals influence market share, respond to sales and rank by market value', () => {
    const strong = trading();
    const weak = trading();
    strong.competitors.forEach(r => r.reputation = 100);
    weak.competitors.forEach(r => r.reputation = 0);
    assert.equal(sim.advance(weak, fixed).sold, sim.advance(strong, fixed).sold);
    assert.ok(strong.competitors.every((r,i)=>r.lastSold > weak.competitors[i].lastSold));
    assert.ok(strong.history[0].share < weak.history[0].share);
    const game = trading();
    const idle = start();
    for (let i = 0; i < 8; i++) {
        sim.advance(game, fixed);
        sim.advance(idle, fixed);
    }
    assert.ok(game.competitors.reduce((sum,r)=>sum+r.unitsSold,0) < idle.competitors.reduce((sum,r)=>sum+r.unitsSold,0));
    assert.ok(game.competitors.some(r=>r.learning>0));
    const ranking = sim.rankings(game);
    assert.equal(ranking.length, 4);
    assert.equal(ranking.filter(r => r.player).length, 1);
    assert.ok(ranking.every((r, i) => !i || r.score <= ranking[i - 1].score));
    assert.deepEqual(reload(game), game);
});

test('CSV is chronological, quotes user text, protects formula-like names and keeps negative amounts numeric', () => {
    const game = start();
    sim.launch(game, product({ name: '=X,"hello"' }));
    sim.advance(game, fixed);
    const csv = sim.exportCSV(game);
    assert.ok(csv.startsWith('Week,Description,Amount\r\n"Week 1","Starting owner capital",50000.00'));
    assert.ok(csv.includes('"\'=X,""hello"": '));
    assert.ok(csv.includes(',-5000.00'));
    assert.equal(csv.split('\r\n').length, game.finances.transactions.length + 1);
});

test('long runs bound reputation and ledger size without discarding totals', () => {
    const game = trading();
    sim.hire(game, 'Uma', 'Operations', 404.75);
    for (let i = 0; i < 600; i++) {
        sim.advance(game);
        checkBalance(game);
    }
    assert.equal(game.finances.transactions.length, sim.LEDGER_LIMIT);
    assert.ok(game.finances.trimmed);
    assert.equal(game.reputation, 100);
    assert.ok(game.competitors.every(r => r.reputation <= 100));
    assert.deepEqual(reload(game), game);
});

test('UK expansion unlocks at £500k company value and stays unlocked after paying the branch fee', () => {
    const g = sim.migrate({ products: [], cities: ['Amesbury'], money: 499799.99, reputation: 1 });
    assert.equal(sim.valueOfCompany(g), 499999.99);
    const before = reload(g);
    assert.equal(sim.expand(g, 'London'), false);
    assert.deepEqual(g, before);
    g.money = 499800;
    assert.equal(sim.valueOfCompany(g), 500000);
    for (const city of ['Paris', 'Amesbury', undefined, '']) assert.equal(sim.expand(g, city), false);
    assert.ok(sim.expand(g, 'London'));
    assert.equal(g.money, 487800);
    assert.ok(sim.valueOfCompany(g) >= 500000);
    assert.equal(g.otherLocations.London.restrictedCash,50000);
    const saved = reload(g);
    assert.ok(sim.ukUnlocked(saved));
    assert.equal(sim.expand(saved, 'London'), false);
    assert.ok(sim.expand(saved, 'Cardiff'));
    assert.deepEqual(saved.cities, ['Amesbury', 'London', 'Cardiff']);
    assert.equal(sim.strategyAPI.enterCountry(saved, 0), false);
});

test('overseas markets unlock at £1m without requiring a UK branch', () => {
    const g = sim.migrate({ products: [], cities: ['London'], money: 999999.99 });
    const api = sim.strategyAPI;
    assert.equal(api.enterCountry(g, 0), false);
    assert.equal(g.money, 999999.99);
    g.money = 1000000;
    const fee = api.marketQuote(g, api.countries[0]).cost;
    assert.ok(api.enterCountry(g, 0));
    assert.equal(g.money, 1000000 - fee);
    const saved = reload(g);
    assert.ok(sim.ukUnlocked(saved));
    assert.ok(sim.overseasUnlocked(saved));
    assert.ok(api.enterCountry(saved, 1));
    saved.money = 10;
    assert.equal(api.enterCountry(saved, 2), false);
});

test('legacy locations keep their demand and can be named for free without adding branches', () => {
    const g = sim.migrate({products: [], expansions:1, strategy:{countries:['Ireland']}});
    assert.equal(sim.nameLocation(g, 'Paris'), false);
    assert.ok(sim.nameLocation(g, 'Amesbury'));
    assert.equal(sim.nameLocation(g, 'Amesbury'), false);
    assert.ok(sim.nameLocation(g, 'Edinburgh'));
    assert.equal(sim.nameLocation(g, 'Belfast'), false);
    assert.equal(sim.expand(g, 'Belfast'), false);
    assert.equal(g.money, 50000);
    assert.equal(g.expansions, 1);
    assert.deepEqual(reload(g).cities, ['Amesbury','Edinburgh']);
    assert.deepEqual(reload(g).strategy.countries, ['Ireland']);
    assert.equal(sim.strategyAPI.enterCountry(g, 1), false);
});


// Difficulty rates must stay ordered in every economy; older Hard saves remain High.
test('full difficulty tiers control AI, tax and new fixed loan offers', () => {
    const tiers = ['Expert','High','Standard','Easy'];
    assert.deepEqual(Object.keys(sim.difficulties), tiers);
    const games = tiers.map(difficulty => sim.migrate({...start(), difficulty}));
    assert.deepEqual(games.map(sim.taxRate), [45,30,15,5]);
    assert.deepEqual(games.map(g=>sim.loanRate(5000,g)), [.20,.15,.10,.05]);
    assert.deepEqual(games.map(g=>sim.loanRate(10000,g)), [.25,.20,.15,.10]);
    for (const cycle of ['Recession','Expansion']) {
        for (const g of games) g.strategy.cycle = cycle;
        const rates = games.map(g=>sim.loanRate(5000,g));
        assert.ok(rates.every((r,i)=>i===0||r<rates[i-1]));
    }
    assert.equal(sim.migrate({...start(),difficulty:'Hard'}).difficulty,'High');
    const g=games[2]; g.strategy.cycle='Stable';
    assert.ok(sim.borrow(g,{amount:5000,weeks:12,purpose:'Test'}));
    g.difficulty='Expert';
    assert.equal(reload(g).loan.rate,.10);
});

test('tax year charges positive local net profit once per site and preserves reports after reload', () => {
    const history = profit => [{week:16, revenue:5000, expenses:5000-profit, profit, cash:50000, share:0}];
    const g = sim.migrate({name:'Tax demo',industry:'Technology',products:[],cities:['London','Leeds','Amesbury'],expansions:2,week:17,
        difficulty:'Expert',money:50000,history:history(1000),
        finances:{revenue:5000,expenses:4000,weekExpenses:0},
        otherLocations:{
            Leeds:{difficulty:'Easy',money:50000,history:history(2000),finances:{revenue:5000,expenses:3000,weekExpenses:0}},
            Amesbury:{difficulty:'High',money:50000,history:history(-1000),finances:{revenue:5000,expenses:6000,weekExpenses:0}}
        }});
    sim.advance(g,fixed);
    assert.equal(g.money,49550);
    assert.equal(g.otherLocations.Leeds.money,49900);
    assert.equal(g.otherLocations.Amesbury.money,50000);
    assert.equal(g.history.at(-1).tax,450);
    assert.equal(g.otherLocations.Leeds.history.at(-1).tax,100);
    assert.equal(g.otherLocations.Amesbury.history.at(-1).tax,0);
    assert.equal(g.finances.transactions.filter(t=>t.description.startsWith('Tax year payment')).length,1);
    const r=reload(g), report=sim.taxYearReport(r);
    assert.equal(report.tax,550);
    assert.equal(report.beforeTax,2000);
    assert.equal(report.profit,1450);
    assert.ok(sim.swapLocation(r,'Leeds'));
    assert.equal(sim.taxRate(r),5);
    sim.advance(r,fixed);
    assert.equal(r.money,49900);
    assert.equal(sim.taxYearReport(r).tax,550);
});

