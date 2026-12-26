'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../expansion-catalog.js');
const sim = require('../simulation.js');
const company = () => sim.migrate({name: 'Test', industry: 'Technology', description: 'Simulation', cities: ['Amesbury'], products: [], money: 10000000});
test('all seven continent datasets total 101 distinct locations with valid currency quotes', () => {
    assert.deepEqual(catalog.regions.map(region => region.cities.length), [10,20,18,12,16,13,12]);
    assert.equal(new Set(sim.regionalCities.map(city => city.locationId)).size, 101);
    assert.equal(new Set(sim.regionalCities.map(city => city.name)).size, 101);
    const game = company();
    for (const city of sim.regionalCities) {
        const quote = sim.strategyAPI.marketQuote(game, {currency: city.currency, localCost: city.entryFee});
        assert.ok(quote.rate > 0 && quote.cost > 0 && Number.isFinite(quote.cost), city.name);
        assert.equal(city.competitors.length, 3);
    }
});
test('each regional branch requires its own access, is charged the quote and persists with its own grant', () => {
    for (const region of sim.expansionRegions) {
        const game = company();
        const city = region.cities[0];
        const before = game.money;
        const cost = sim.strategyAPI.marketQuote(game,{currency:city.currency,localCost:city.entryFee}).cost;
        assert.equal(sim.strategyAPI.enterExpansionCity(game,region.id,city.id,false),false);
        assert.equal(game.money,before);
        assert.equal(sim.strategyAPI.enterExpansionCity(game,'invalid',city.id,true),false);
        assert.ok(sim.strategyAPI.enterExpansionCity(game,region.id,city.id,true));
        assert.equal(game.money,sim.round(before-cost));
        assert.equal(game.otherLocations[city.locationId].money,50000);
        assert.equal(game.otherLocations[city.locationId].restrictedCash,50000);
        assert.equal(sim.strategyAPI.enterExpansionCity(game,region.id,city.id,true),false);
        assert.ok(sim.swapLocation(game,city.name));
        const restored=sim.migrate(JSON.parse(JSON.stringify(game)));
        assert.equal(restored.activeLocation,city.name);
        assert.equal(restored.money,50000);
        assert.ok(restored.strategy[region.saveKey].includes(city.id));
        assert.ok(sim.swapLocation(restored,'Amesbury'));
        assert.equal(restored.money,sim.round(before-cost));
        assert.equal(sim.strategyAPI.enterExpansionCity(restored,region.id,city.id,true),false);
    }
});
test('old Europe save IDs and balances survive regional catalog migration', () => {
    const game=company();
    assert.ok(sim.strategyAPI.enterEuropeCity(game,'paris',true));
    const saved=JSON.parse(JSON.stringify(game));
    for (const region of sim.expansionRegions.slice(1)) delete saved.strategy[region.saveKey];
    const restored=sim.migrate(saved);
    assert.equal(restored.otherLocations['europe:paris'].money,50000);
    assert.deepEqual(restored.strategy.europeCities,['paris']);
    assert.deepEqual(restored.strategy.northAmericaCities,[]);
});
test('continent selector renders only the selected region and locked markets cannot be entered', () => {
    let access = 'europe';
    const context=vm.createContext({sim, game:company(), ExpansionCatalog:catalog,
        ExpansionAccess:{snapshot:()=>({checked:true,test:[access],owned:[]}),has:id=>id===access},
        esc:s=>String(s), cash:n=>'£'+n.toFixed(2), Intl});
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..','locations.js'),'utf8'),context);
    for (const region of sim.expansionRegions) {
        const html=vm.runInContext(`selectedContinent=${JSON.stringify(region.id)};selectedExpansionCity='';continentPanel()`,context);
        assert.equal([...html.matchAll(/value="(?:europe|asia|north-america|south-america|africa|oceania|antarctica)"/g)].length,7);
        assert.equal([...html.matchAll(/class="europe-city /g)].length,region.cities.length);
        const button=html.match(/<button[^>]*data-action="enter-expansion-city"[^>]*>/)[0];
        assert.equal(button.includes('disabled'), region.id!==access);
        access=region.id;
        const enabled=vm.runInContext('continentPanel()',context).match(/<button[^>]*data-action="enter-expansion-city"[^>]*>/)[0];
        assert.equal(enabled.includes('disabled'),false);
    }
});
