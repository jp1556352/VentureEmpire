'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sim = require('../simulation');
const api = sim.strategyAPI;
const catalog = require('../expansion-catalog');
const reload = g => sim.migrate(JSON.parse(JSON.stringify(g)));
const start = (money=30000000) => sim.migrate({name:'Test',industry:'Technology',cities:['Amesbury'],money,products:[]});

test('every continent has a working city catalog, quotes, verified entry, distinct branch IDs and save migration',()=>{
    const game = start();
    const all = Object.entries(sim.expansionRegionConfig).flatMap(([id,p])=>p.cities.map(c=>({id,c,key:p.key})));
    assert.equal(all.length,101);
    assert.equal(new Set(all.map(x=>x.c.locationId)).size,101);
    assert.equal(new Set(all.map(x=>x.c.name)).size,101);
    for(const {id,c,key} of all){
        const cost = api.marketQuote(game,{currency:c.currency,localCost:c.entryFee}).cost;
        assert.ok(Number.isFinite(cost) && cost>0);
        assert.equal(api.enterExpansionCity(game,id,c.id,false),false);
        const before=game.money;
        assert.ok(api.enterExpansionCity(game,id,c.id,true),c.name);
        assert.equal(game.money,sim.round(before-cost));
        assert.equal(sim.locationStateFor(game,c.name).restrictedCash,50000);
        assert.equal(sim.locationStateFor(game,c.name).competitors[0].name,c.competitors[0]);
        assert.ok(game.strategy[key].includes(c.id));
        assert.equal(api.enterExpansionCity(game,id,c.id,true),false);
        assert.equal(sim.expansionPackForLocation(c.name),id);
    }
    assert.equal(sim.locationNames(game).length,102);
    const saved=reload(game);
    for(const [id,region] of Object.entries(sim.expansionRegionConfig)){
        const c=region.cities[0];
        assert.ok(sim.swapLocation(saved,c.name));
        assert.equal(saved.activeLocation,c.name);
        assert.equal(sim.taxRate(saved),sim.round(sim.difficulties.Standard.tax*c.tax));
    }
    sim.advance(saved,()=>0.5);
    assert.deepEqual(reload(saved),saved);
});

test('regional access, value unlock, purchase freeze and sufficient unrestricted cash are required',()=>{
    const g=start(50000);
    for(const [id,p] of Object.entries(sim.expansionRegionConfig)){
        assert.equal(api.enterExpansionCity(g,id,p.cities[0].id,true),false);
    }
    const frozen=start();
    frozen.week=16;
    assert.ok(sim.purchasesFrozen(frozen.week));
    assert.equal(api.enterExpansionCity(frozen,'asia','tokyo',true),false);
    assert.equal(api.enterExpansionCity(start(),'invalid','tokyo',true),false);
});
test('polar contracts deliver eligible existing stock and pay only once',()=>{
    const g=start();
    assert.ok(api.enterAntarcticaCity(g,'mcmurdo',true));
    assert.ok(sim.swapLocation(g,'McMurdo'));
    assert.ok(api.antarcticaContract(g,'Test supply',25000,100,80,6));
    assert.equal(api.deliverPolarContract(g),false);
    assert.ok(sim.launch(g,{name:'Research equipment',category:'Other',description:'Equipment',developmentCost:1000,unitCost:10,price:40}));
    const p=g.products[0];
    p.tier=2;
    assert.ok(sim.manufacture(g,p,100));
    const cash=g.money;
    assert.ok(api.deliverPolarContract(g));
    assert.equal(p.stock,0);
    assert.equal(g.money,sim.round(cash+25000));
    assert.equal(g.strategy.antarctica.contracts[0].status,'Completed');
    assert.equal(api.deliverPolarContract(g),false);
    assert.deepEqual(reload(g),g);
});
test('all eleven catalog entries correspond to implemented regions or thematic controls',()=>{
    const themes=['careers','industrial-revolution','financial-district','corporate-empire'];
    assert.deepEqual(new Set([...Object.keys(sim.expansionRegionConfig),...themes]),new Set(catalog.packs.map(p=>p.id)));
    const dev=fs.readFileSync(require.resolve('../developer-tools.js'),'utf8');
    assert.doesNotMatch(dev,/Gameplay not integrated in this build/);
});
