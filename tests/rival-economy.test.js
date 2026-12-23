'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');
const start = (difficulty = 'Standard') => sim.migrate({name:'AI test',industry:'Technology',difficulty,products:[],cities:['Amesbury']});
const tick = (g, random = 0.5) => sim.advance(g, () => random);
const reload = g => sim.migrate(JSON.parse(JSON.stringify(g)));

test('legacy rival saves retain recorded sales, identity, tactic and learning with new opening balances', () => {
    const g = start();
    const x = g.competitors[0];
    Object.assign(x,{revenue:5000,unitsSold:100,learning:0.35,tactic:'Value'});
    const old = JSON.parse(JSON.stringify(g));
    for (const r of old.competitors) for (const key of ['cash','stock','stockValue','expenses','profit','lastRevenue','lastExpenses','lastProfit','lastDemand','lastPrice','cashShortWeeks','bankrupt']) delete r[key];
    const newer = reload(old), r = newer.competitors[0];
    assert.equal(r.revenue,5000); assert.equal(r.unitsSold,100);
    assert.equal(r.learning,0.35); assert.equal(r.tactic,'Value'); assert.equal(r.id,x.id);
    assert.equal(newer.money,g.money);
    assert.ok(r.cash > 0);
    assert.deepEqual(reload(newer),newer);
});

test('inventory, cash, expenses and actual trading prices reconcile over 40 weeks', () => {
    const g = start();
    for (let i=0;i<40;i++) {
        const before = new Map(g.competitors.map(r=>[r.id,{...r}]));
        tick(g,i%2?0.99:0.01);
        for (const r of g.competitors) {
            const prev = before.get(r.id);
            if (!prev || prev.bankrupt) continue;
            assert.ok(r.cash >= 0 && r.stock >= 0 && r.stockValue >= 0);
            assert.equal(r.lastRevenue,sim.round(r.lastPrice*r.lastSold));
            assert.equal(r.lastProfit,sim.round(r.lastRevenue-r.lastExpenses));
            assert.equal(r.profit,sim.round(prev.profit+r.lastProfit));
            assert.equal(r.cash,sim.round(prev.cash + r.lastProfit + prev.stockValue - r.stockValue));
        }
        assert.deepEqual(reload(g),g);
    }
});

test('unfunded firms cannot manufacture, invest or launch and close after three missed operating payments', () => {
    const g = start(), r = g.competitors[0];
    r.cash=0; r.stock=0; r.stockValue=0;
    const lines=r.lines, rep=r.reputation;
    tick(g);tick(g);const week=tick(g);
    assert.equal(r.lines,lines); assert.equal(r.reputation,rep);
    assert.equal(r.lastSold,0); assert.ok(r.bankrupt);
    assert.ok(week.news.some(n=>n.includes(r.name+' closed')));
    assert.ok(!sim.rankings(g).some(x=>x.id===r.id));
    assert.ok(!sim.strategyAPI.acquire(g,0));
    assert.ok(reload(g).competitors[0].bankrupt);
    assert.ok(!tick(g).news.some(n=>n.includes(r.name+' closed')));
});

test('rival competition responds to prices, variety, reputation and local difficulty', () => {
    const g=start(), stronger=reload(g);
    for(const r of stronger.competitors) {r.reputation=90;r.averagePrice=15;r.lines=5;}
    assert.ok(sim.rivalPressure(stronger)>sim.rivalPressure(g));
    assert.ok(sim.rivalPressure(start('Expert'))>sim.rivalPressure(start('Easy')));
    const item={name:'Item',category:'Other',description:'Test',price:40,unitCost:10,developmentCost:1000};
    sim.launch(g,item);sim.launch(stronger,item);
    assert.ok(tick(g).sold>tick(stronger).sold);
});

test('profit-based learning copies tactics but not unpaid product launches', () => {
    const g=start('Expert');
    g.week=3;
    const [leader,peer,third]=g.competitors;
    leader.averagePrice=70;leader.reputation=90;leader.lines=8;leader.tactic='Premium';leader.stock=100;leader.stockValue=100;
    peer.cash=100;peer.stock=0;peer.stockValue=0;peer.tactic='Value';
    third.cash=0;
    const lines=peer.lines;
    tick(g);
    assert.ok(leader.lastProfit > peer.lastProfit);
    assert.equal(peer.tactic,leader.tactic);
    assert.ok(peer.learning > 0);
    assert.equal(peer.lines,lines);
});

test('entrant starts at least 30% ahead, remains distinctly named and preserves the active cap', () => {
    let g=start();
    for(let i=0;i<165;i++){
        tick(g);
        if((i+1)%15===0){
            const rows=sim.rankings(g), entrant=rows.find(r=>r.entered===i+1), player=rows.find(r=>r.player);
            assert.ok(entrant && entrant.score>=player.score*1.3-0.01);
            assert.ok(rows.length <=11);
        }
        assert.equal(new Set(g.competitors.map(r=>r.name)).size,g.competitors.length);
        g=reload(g);
    }
});

test('local difficulty and rival finances remain separate across branch swaps', () => {
    const g=start('Expert');g.money=1000000;
    assert.ok(sim.expand(g,'London'));
    assert.equal(g.otherLocations.London.difficulty,'Standard');
    const r=g.competitors[0], peer=g.otherLocations.London.competitors[0];
    r.cash=7500;peer.cash=15000;
    tick(g);
    assert.notEqual(r.cash,peer.cash);
    assert.ok(sim.swapLocation(g,'London'));
    assert.equal(g.difficulty,'Standard');
    assert.deepEqual(reload(g),g);
});
