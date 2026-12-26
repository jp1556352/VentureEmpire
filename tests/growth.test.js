'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');
const fixed = () => 0.5;
const next = game => sim.advance(game, fixed);
const reload = game => sim.migrate(JSON.parse(JSON.stringify(game)));
function start(industry = 'Technology') {
    const game = sim.migrate({ name: 'Venture', industry, products: [] });
    sim.launch(game, { name: 'One', category: 'Electronics', description: 'First product', price: 49, unitCost: 20, developmentCost: 5000 });
    return game;
}

test('charts include one-off costs exactly once, support negative profit and record true market share', () => {
    const g = start();
    const w = next(g);
    const h = g.history[0];
    assert.equal(h.expenses, 5000 + w.production);
    assert.equal(h.profit, g.money - 50000);
    assert.equal(h.cash, g.money);
    assert.equal(h.share, sim.round(w.sold * 100 / (w.sold + g.competitors.reduce((a,r) => a + r.lastSold, 0))));
    assert.deepEqual(reload(g), g);
    next(g);
    assert.equal(g.history[1].expenses, g.lastWeek.production);
    for(let i = 0; i < 110; i++) next(g);
    assert.equal(g.history.length, 112);
    assert.equal(g.history.filter(row=>row.result).length,104);
    assert.equal(g.history[0].result,undefined);
    assert.equal(g.history[0].week,1);
    assert.equal(g.history.at(-1).week, 112);
    assert.deepEqual(reload(g), g);
});

test('warehouse charges once and recognises cost as units leave stock', () => {
    const g = start();
    const p = g.products[0];
    assert.equal(sim.manufacture(g, p, 251), false);
    assert.equal(sim.manufacture(g, p, 2.5), false);
    assert.ok(sim.manufacture(g, p, 25));
    assert.equal(g.money, 44550);
    assert.equal(sim.inventory(g), 450);
    const w = next(g);
    assert.equal(g.money, 44550 + w.revenue);
    assert.equal(w.production, 18 * w.sold);
    assert.equal(g.money + sim.inventory(g), 50000 + g.finances.revenue - g.finances.expenses);
    p.stockOnly = true;
    const w2 = next(g);
    assert.ok(w2.missed > 0);
    assert.equal(p.stock, 0);
    assert.equal(p.unitsSold, 25);
    assert.equal(next(g).sold, 0);
    assert.ok(sim.growWarehouse(g));
    assert.equal(sim.capacity(g), 500);
    assert.deepEqual(reload(g), g);
});

test('team development changes performance and payroll while low morale causes resignations', () => {
    const g = start();
    sim.hire(g,'Lee','Sales',100);
    const e = g.employees[0];
    assert.equal(sim.promote(g,e), false);
    assert.ok(sim.train(g,e));
    assert.ok(sim.promote(g,e));
    assert.equal(sim.performance(e), 1.5);
    assert.equal(e.salary, 450);
    assert.equal(next(g).wages, 450);
    sim.hire(g,'Sky','Marketing',100);
    for(let i=0; i<9; i++) next(g);
    assert.equal(g.employees.length, 1);
    assert.match(g.lastWeek.news.join(' '), /Sky resigned/);
    assert.equal(next(g).wages, 450);
    assert.deepEqual(reload(g),g);
});

test('debt changes cash but never revenue or value, interest affects profit, and repayments clear every penny', () => {
    for (const offer of [{amount:5000,weeks:12}, {amount:15000,weeks:24}, {amount:30000,weeks:36}]) {
        offer.purpose = 'Stock';
        const g = start();
        const initial = sim.valueOfCompany(g);
        g.products[0].active = false;
        assert.ok(sim.borrow(g,offer));
        assert.equal(sim.borrow(g,offer),false);
        assert.equal(sim.valueOfCompany(g),initial);
        assert.equal(g.finances.revenue,0);
        let principal = 0, interest = 0;
        for(let i = 0; i < offer.weeks; i++){
            const due = sim.payment(g.loan);
            const w = next(g);
            assert.equal(w.interest,due.interest);
            principal = sim.round(principal + w.principal);
            interest = sim.round(interest + w.interest);
            assert.deepEqual(reload(g),g);
        }
        assert.equal(principal,offer.amount);
        assert.equal(interest,offer.amount < 10000 ? 500 : offer.amount * 0.15);
        assert.equal(g.money,sim.round(45000-interest));
        assert.equal(g.loan,null);
    }
});
test('negative cash gives a rescue window before bankruptcy and a closed company stays readable', () => {
    const g=start();
    g.money = -1;
    g.products[0].active = false;
    next(g);next(g);
    assert.equal(g.deficitWeeks,2);
    const rescued = reload(g);
    assert.ok(sim.borrow(rescued,{amount:5000,weeks:12,purpose:'Wages'}));
    next(rescued);
    assert.equal(rescued.deficitWeeks,0);
    assert.ok(sim.payOff(Object.assign(rescued,{ money: 10000 })));
    next(g);
    assert.ok(g.bankrupt);
    assert.equal(next(g),null);
    assert.equal(sim.borrow(g,{amount:15000,weeks:24,purpose:'Development'}),false);
    assert.deepEqual(reload(g),g);
});

test('achievements unlock once and remain after the original condition ends', () => {
    const g=start();
    sim.manufacture(g,g.products[0],50);
    assert.deepEqual(sim.award(g),['Stocked up']);
    next(g);
    assert.equal(g.awards.first,1);
    assert.ok(sim.stocked(g) < 50);
    assert.equal(g.awards.stock,1);
    assert.deepEqual(sim.award(g),[]);
    assert.deepEqual(reload(g),g);
});

test('events are saved in advance and affect the correct week only', () => {
    const g=start();
    sim.advance(g,()=>0);
    assert.equal(g.event,'viral');
    const other=reload(g);
    assert.equal(other.event,'viral');
    other.event='normal';
    assert.ok(next(g).sold>next(other).sold);
    assert.equal(g.event,'normal');
    g.event='shortage';
    assert.equal(sim.batchCost(g,g.products[0],10),225);
    assert.ok(next(g).news.join(' ').includes('shortage'));
});

test('rivals compete on pricing, variety and sales without a blanket player-demand penalty', () => {
    const g=start(), alternate=start();
    alternate.competitors.forEach(r=>{r.averagePrice=10;r.lines=6;});
    assert.equal(next(g).sold, next(alternate).sold);
    assert.ok(alternate.competitors.reduce((n,r)=>n+r.lastSold,0) > g.competitors.reduce((n,r)=>n+r.lastSold,0));
    assert.ok(alternate.history[0].share < g.history[0].share);
    g.products[0].price=30;
    next(g);
    assert.ok(g.competitors.some(r=>r.averagePrice<30));
    assert.ok(g.competitors.some(r=>r.lines>1));
    assert.deepEqual(reload(g),g);
});

test('research is paid once, runs over weeks and unlocks permanent upgrades', () => {
    let g=start();
    assert.ok(sim.research(g,g.products[0]));
    assert.equal(g.money,43400);
    assert.equal(sim.research(g,g.products[0]),false);
    next(g);
    g=reload(g);
    assert.equal(g.products[0].research,1);
    next(g);
    const p=g.products[0];
    assert.equal(p.tier,1);
    assert.equal(sim.productionFactor(g,p),0.85);
    sim.hire(g,'Dev','Product development',550);
    assert.ok(sim.research(g,p));
    assert.equal(p.research,2);
    next(g);next(g);
    assert.ok(sim.referencePrice(5000,g,p)>60);
    assert.ok(sim.research(g,p));
    next(g);next(g);next(g);
    assert.equal(p.tier,3);
    assert.equal(sim.research(g,p),false);
});
test('eight industries have distinct rules and old products retain their original guide prices', () => {
    const retail=start('Retail'),food=start('Food & Drink'),auto=start('Automotive');
    assert.equal(sim.capacity(retail),500);
    assert.equal(sim.batchDiscount(food),20);
    assert.ok(sim.referencePrice(5000,auto)>sim.referencePrice(5000,food)*50);
    assert.equal(sim.referencePrice(5000,food,{priceScale:1}),sim.referencePrice(5000));
    for(const name of Object.keys(sim.sectors)) {
        const g=start(name);
        g.products[0].price=sim.referencePrice(5000,g);
        assert.ok(next(g).sold>0);
        assert.deepEqual(reload(g),g);
    }
});

test('weekly choices expire without changing list prices and unavailable plans never charge', () => {
    const g=start();
    const other=reload(g);
    const sale=sim.advance(g,fixed,'sale');
    assert.ok(sale.sold>next(other).sold);
    assert.equal(sale.revenue,sale.sold*44.1);
    assert.equal(g.products[0].price,49);
    const normal=next(g);
    assert.equal(normal.revenue,normal.sold*49);
    g.money=1;
    const before=reload(g);
    assert.equal(sim.advance(g,fixed,'outreach'),null);
    assert.equal(sim.advance(g,fixed,'fake'),null);
    assert.deepEqual(g,before);
});

test('two years in all eight sectors reconcile graphs, inventory, loans, ledger and reloads every week', () => {
    for (const industry of Object.keys(sim.sectors)) {
        const g = start(industry);
        let seed = 43;
        const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
        const p = g.products[0];
        p.price = sim.round(49 * sim.sector(g).scale);
        p.unitCost = sim.round(20.17 * sim.sector(g).scale);
        assert.ok(sim.borrow(g,{amount:15000,weeks:24,purpose:'Development'}));
        sim.hire(g,'Jo','Operations',400);
        sim.campaign(g,'September','Search advertising',1000);
        for (let i = 0; i < 104; i++) {
            if (!(i % 5)) sim.manufacture(g,p,Math.min(25,sim.capacity(g)-p.stock));
            if (!(i % 15) && i < 45) sim.research(g,p);
            if (i === 46) {
                assert.ok(sim.nameLocation(g, 'Amesbury'));
                const eligible = sim.ukUnlocked(g) && g.money >= sim.expansionCost(g);
                assert.equal(sim.expand(g, 'Bristol'), eligible);
            }
            const choices = sim.decisions(g).filter(c => !c.cost || c.cost<=g.money);
            const choice = choices[Math.floor(random()*choices.length)];
            assert.ok(sim.advance(g,random,choice.id),industry+' week '+i);
            const profit = sim.round(g.finances.revenue - g.finances.expenses);
            const net = sim.round(g.money + sim.inventory(g) - (g.loan?.balance || 0) - 50000);
            assert.equal(net,profit);
            assert.equal(sim.round(g.history.reduce((a,h)=>a+h.profit,0)),profit);
            assert.equal(sim.round(g.finances.transactions.reduce((a,t)=>a+t.amount,0)),g.money);
            assert.ok(g.history.at(-1).share >= 0 && g.history.at(-1).share <= 100);
            assert.deepEqual(reload(g),g);
        }
    }
});
