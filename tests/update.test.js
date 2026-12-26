'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');

const tick = game => sim.advance(game, () => 0.5);
const reload = game => sim.migrate(JSON.parse(JSON.stringify(game)));
const item = {name:'Arc',category:'Electronics',description:'Speaker',unitCost:12,price:41.99,developmentCost:1000};
const make = (extra = {}) => {
    const game = sim.migrate({name:'Studio',products:[],industry:'Technology',cities:['Amesbury'],...extra});
    sim.launch(game,item);
    return game;
};

test('every product style survives a save, including optional details, and old products get defaults',()=>{
    const g = make({money:1000000});
    const p = g.products[0];
    delete p.design;
    assert.equal(reload(g).products[0].design.shape,'Phone');
    for (const [category,shapes] of Object.entries(sim.designs)) {
        for (const shape of shapes) {
            const design = {shape,pattern:'Dots',colour:'#456fff',label:'NOVA',specs:['Blue','Pro']};
            assert.ok(sim.launch(g,{...item,category,design}));
            assert.deepEqual(reload(g).products.at(-1).design,design);
        }
    }
    assert.ok(sim.manufacture(g,p,10));
    const before = g.money;
    assert.ok(sim.redesign(g,p,{shape:'Laptop',colour:'url(example)',pattern:'Fake',label:' New '}));
    assert.deepEqual(p.design,{shape:'Laptop',colour:'#a3e635',pattern:'Plain',label:'New',specs:['','']});
    assert.equal(g.money,before);
    assert.equal(p.stock,10);
    assert.equal(g.products[1].design.shape,'Phone');
    assert.equal(sim.redesign(g,{...p},{}),false);
    assert.deepEqual(reload(g),g);
});

test('celebrity promotions require a name, reward a matching industry and pay once',()=>{
    const g = make(), amount = g.money;
    for (const name of ['', '   ', 'A'.repeat(51)]) assert.equal(sim.campaign(g,'Launch',sim.celebrityChannel,1000,name),false);
    assert.equal(g.money,amount);
    assert.ok(sim.campaign(g,'Launch',sim.celebrityChannel,1000,' Theo Park '));
    const star = g.campaigns[0];
    assert.equal(star.celebrity,'Theo Park');
    assert.equal(star.boost,22);
    assert.equal(sim.campaignBoost(1000,sim.celebrityChannel,'Guest',g.industry),17.6);
    assert.ok(sim.campaign(g,'Other','Local promotion',100,'Ignored'));
    assert.equal(g.campaigns.at(-1).celebrity,'');
    assert.equal(g.money,amount - 1100);
    for (let i=0;i<5;i++) tick(g);
    assert.equal(star.weeksRemaining,0);
    assert.deepEqual(reload(g),g);
});

test('loan applications validate the purpose, principal and whole weeks before moving cash',()=>{
    const g = make(), snapshot = reload(g);
    const request = {amount:1234,weeks:22,purpose:'Stock'};
    for (const bad of [{purpose:' '},{purpose:null},{purpose:'a'.repeat(121)},{amount:1000001},{amount:99.99},
            {amount:100.001},{amount:Infinity},{weeks:0},{weeks:105},{weeks:3.5}]) {
        assert.equal(sim.borrow(g,{...request,...bad}),false);
    }
    assert.equal(sim.borrow(g,0),false);
    assert.deepEqual(g,snapshot);
});

test('fixed full-term interest switches exactly at £10,000 and settles to the penny',()=>{
    for (const [amount,weeks,rate,charge] of [[9999.99,104,0.10,1000],[10000,1,0.15,1500],[10000.10,13,0.15,1500.02],[100.05,104,0.10,10.01]]) {
        let g = make();
        g.products[0].active=false;
        const initial = g.money;
        assert.ok(sim.borrow(g,{amount,weeks,purpose:' Stock '}));
        assert.equal(g.loan.rate,rate);
        assert.equal(g.loan.purpose,'Stock');
        assert.equal(g.loan.interestLeft,charge);
        assert.equal(sim.settlement(g.loan),sim.round(amount+charge));
        for (let i=0;i<weeks;i++) {
            g = reload(g);
            assert.equal(g.loan.rate,rate);
            tick(g);
        }
        assert.equal(g.loan,null);
        assert.equal(g.money,sim.round(initial-charge));
        assert.equal(g.finances.expenses,sim.round(1000+charge));
        assert.equal(g.finances.revenue,0);
        assert.ok(g.awards.repaid);
        assert.deepEqual(reload(g),g);
    }
});

test('early settlement charges only the remaining principal and interest once',()=>{
    const g=make();
    g.products[0].active=false;
    assert.ok(sim.borrow(g,{amount:15000,weeks:12,purpose:'Supplies'}));
    tick(g);
    const cash=g.money;
    g.money=g.loan.balance;
    assert.equal(sim.payOff(g),false);
    g.money=cash;
    assert.ok(sim.payOff(g));
    assert.equal(g.money,49000-2250);
    assert.equal(g.finances.expenses,3250);
    assert.equal(g.repaid,1);
    assert.equal(sim.payOff(g),false);
    assert.deepEqual(reload(g),g);
});

test('difficulty affects local rivals and tax; new branches start Standard and retain independent difficulty',()=>{
    const sales=[];
    for (const difficulty of ['Easy','Standard','High','Expert']) {
        const g=make({difficulty,money:1000000});
        const tax=sim.taxRate(g);
        assert.equal(tax, {Easy:5,Standard:15,High:30,Expert:45}[difficulty]);
        assert.ok(sim.expand(g,'London'));
        tick(g);
        sales.push(g.competitors.reduce((n,r)=>n+r.lastSold,0));
        assert.ok(sim.swapLocation(g,'London'));
        assert.equal(reload(g).difficulty,'Standard');
        for (const r of g.competitors) assert.ok(sim.rivalRating(g,r)>=1 && sim.rivalRating(g,r)<=5);
        assert.ok(sim.swapLocation(g,'Amesbury'));
        assert.equal(reload(g).difficulty,difficulty);
    }
    assert.ok(sales.every((n,i)=>!i || n>sales[i-1]));
    assert.equal(make({difficulty:'other'}).difficulty,'Standard');
});

test('every fifteenth week adds a stronger local challenger once, including when the player is far ahead',()=>{
    let game=make({money:2000000});
    assert.ok(sim.expand(game,'London'));
    game.products[0].unitsSold=500000;
    game.finances.revenue=10000000;
    for(let week=1;week<=40;week++) {
        tick(game);
        for(const site of [game,game.otherLocations.London]) {
            assert.equal(site.competitors.length,3+Math.floor(week/15));
            if (week%15) continue;
            const rows=sim.rankings(site);
            const entrant=rows.find(r=>r.entered===week), player=rows.find(r=>r.player);
            assert.ok(entrant.score>=player.score*1.3-0.01 && entrant.lastSold>player.lastSold);
            assert.ok(site.lastWeek.news.some(n=>n.includes(entrant.name)));
            assert.ok(site.competitors.every(r=>Number.isFinite(r.averagePrice) && r.strategy));
            assert.equal(new Set(site.competitors.map(r=>r.name)).size,site.competitors.length);
        }
        const next=reload(game);
        assert.deepEqual(next,game);
        game=next;
    }
    assert.ok(sim.swapLocation(game,'London'));
    const transferable=sim.transferableCash(game);
    assert.equal(sim.transfer(game,'deposit',transferable+1),false);
    assert.equal(sim.transfer(game,'deposit',1),true);
    assert.ok(sim.swapLocation(game,'Amesbury'));
    assert.ok(sim.transfer(game,'deposit',100000));
    sim.swapLocation(game,'London');
    sim.transfer(game,'withdraw',100000);
    const acquired = game.competitors.at(-1).id;
    assert.ok(sim.strategyAPI.acquire(game,game.competitors.length-1));
    tick(game);
    assert.ok(sim.marketRows(reload(game)).every(r=>r.id!==acquired));
});

test('market map uses only listed products, accounts for a quiet week and escapes CSV names',()=>{
    const game=make({name:'=SUM(1,2)"'});
    sim.launch(game,{...item,price:60.01});
    const own = () => sim.marketRows(game).find(r=>r.player);
    assert.equal(own().averagePrice,51);
    assert.equal(own().share,null);
    game.products[0].active=false;
    assert.equal(own().averagePrice,60.01);
    tick(game);
    const rows=sim.marketRows(game);
    assert.equal(sim.round(rows.reduce((n,r)=>n+r.share,0)),100);
    assert.equal(sim.round(own().share),game.history.at(-1).share);
    assert.ok(sim.marketCSV(rows).includes("'=SUM(1,2)"));
    game.products[1].active=false;
    assert.equal(own().averagePrice,null);
    assert.equal(own().lines,0);
});

test('all 44 milestone ids are unique and progress can be earned at an inactive location',()=>{
    const g=make({money:1000000,awards:{first:1}});
    assert.equal(sim.milestones.length,44);
    assert.equal(new Set(sim.milestones.map(m=>m.id)).size,44);
    sim.expand(g,'Leeds');
    sim.redesign(g,g.products[0],{label:'X'});
    sim.campaign(g,'Tour',sim.celebrityChannel,1000,'Guest');
    sim.swapLocation(g,'Leeds');
    assert.ok(sim.milestones.every(m=>Number.isFinite(m.read(g))));
    const awards=sim.award(g);
    assert.ok(awards.includes('Star power') && awards.includes('Own label'));
    assert.deepEqual(sim.award(g),[]);
    assert.deepEqual(reload(g).awards,g.awards);
});

test('Excel export includes the numeric table, linked scatter plot and escaped labels',async()=>{
    const pack = require('../market-export');
    const g = make({name:'<Arc & Co>'});
    tick(g);
    const rows = sim.marketRows(g);
    const blob = pack.build(rows,g.activeLocation,g.week);
    const zip = Buffer.from(await blob.arrayBuffer());
    assert.equal(zip.readUInt32LE(0),0x04034b50);
    const end = zip.length - 22;
    assert.equal(zip.readUInt32LE(end),0x06054b50);
    const files = {};
    let offset = zip.readUInt32LE(end+16);
    for(let i=0;i<zip.readUInt16LE(end+10);i++) {
        assert.equal(zip.readUInt32LE(offset),0x02014b50);
        const nameLen = zip.readUInt16LE(offset+28);
        const path = zip.toString('utf8',offset+46,offset+46+nameLen);
        const start = zip.readUInt32LE(offset+42)+30+nameLen;
        files[path] = zip.toString('utf8',start,start+zip.readUInt32LE(offset+24));
        offset += 46 + nameLen;
    }
    const sheet = files['xl/worksheets/sheet1.xml'];
    assert.match(sheet,/&lt;Arc &amp; Co&gt; \(you\)/);
    assert.ok(sheet.includes('SUM($G$22:$G$25)'));
    const plot = files['xl/charts/chart1.xml'];
    assert.match(plot,/<c:scatterChart>/);
    rows.forEach((r,i)=>{
        assert.ok(plot.includes('Market!$D$'+(22+i)));
        assert.ok(plot.includes('Market!$L$'+(22+i)));
        assert.ok(plot.includes('<c:v>'+r.averagePrice+'</c:v>'));
    });
});

test('two years at all 30 sites keep challenges, awards, cash and sales intact when reloaded',()=>{
    const g = make({money:20000000,finances:{transactions:[
        {date:'Week 1',description:'Starting owner capital',amount:20000000}
    ]}});
    for(const name of sim.ukCities.slice(1)) assert.ok(sim.expand(g,name));
    for(const i of sim.strategyAPI.countries.keys()) assert.ok(sim.strategyAPI.enterCountry(g,i));
    assert.ok(sim.transfer(g,'deposit',300000));
    const names = sim.locationNames(g);
    for(const name of names.slice(1)) {
        sim.swapLocation(g,name);
        assert.ok(sim.transfer(g,'withdraw',10000));
        assert.ok(sim.launch(g,item));
    }
    for(let i=0; i<104; i++){
        tick(g);
        sim.swapLocation(g,names[i%names.length]);
    }
    const restored = reload(g);
    assert.deepEqual(restored,g);
    assert.ok(restored.awards.global && restored.awards.veteran);
    for(const site of [restored,...Object.values(restored.otherLocations)]) {
        assert.equal(site.competitors.length,3+Math.floor(104/15));
        assert.equal(site.history.length,104);
        assert.equal(sim.round(site.products.reduce((sum,p)=>sum+p.revenue,0)),site.finances.revenue);
        assert.ok(site.money>0);
        assert.equal(site.history.at(-1).cash,site.money);
        assert.equal(sim.round(site.history.reduce((sum,row)=>sum+row.revenue,0)),site.finances.revenue);
        if (site.finances.trimmed) assert.equal(site.finances.transactions.length,1000);
        else assert.equal(sim.round(site.finances.transactions.reduce((sum,t)=>sum+t.amount,0)),site.money);
    }
});
