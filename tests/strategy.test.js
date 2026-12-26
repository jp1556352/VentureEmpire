'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../simulation');
const api = sim.strategyAPI;
const tick = g => sim.advance(g,()=>0.5);
const reload = g => sim.migrate(JSON.parse(JSON.stringify(g)));
function start() {
    const g=sim.migrate({name:'Arc',industry:'Technology',products:[]});
    sim.launch(g,{name:'Speaker',category:'Electronics',description:'Audio',price:49,unitCost:20,developmentCost:5000});
    return g;
}
test('Industrial, financial and corporate expansions preserve separate expansion state',()=>{
    const g=start();
    g.money=1000000;
    assert.ok(api.buildFactory(g,'Bristol Works','Workshop'));
    assert.equal(g.strategy.industrial.factories.length,1);
    assert.ok(api.sourceIndustrialMaterial(g,'Metals',100));
    assert.equal(g.strategy.industrial.materials.Metals,100);
    assert.ok(api.researchIndustrial(g,'Waste reduction'));
    assert.ok(api.buyCorporateBond(g,'Fictional Bond',1000));
    assert.equal(g.strategy.financial.bonds[0].value,1000);
    assert.ok(api.depositFinancialCash(g,500,52));
    assert.equal(g.strategy.financial.deposits[0].value,500);
    assert.ok(api.forecastFinancials(g));
    assert.match(g.strategy.financial.forecast,/uncertain/);
    assert.ok(api.claimCorporateGrant(g,true));
    assert.equal(g.strategy.corporate.grantClaimed,true);
    assert.equal(api.claimCorporateGrant(g,true),false);
    assert.ok(api.createSubsidiary(g,'Regional Subsidiary',50000));
    assert.equal(g.strategy.corporate.subsidiaries[0].name,'Regional Subsidiary');
    assert.ok(api.assignExecutive(g,'CEO','Alex Morgan'));
    assert.equal(g.strategy.corporate.executives.CEO,'Alex Morgan');
    assert.ok(api.setDepartmentBudget(g,'R&D',12000));
    assert.equal(g.strategy.corporate.departments['R&D'],12000);
    assert.deepEqual(reload(g),g);
});

test('Careers catalogue has exactly 200 unique types and supports career progression',()=>{
    const g=start();
    assert.equal(sim.careers.length,200);
    assert.equal(new Set(sim.careers.map(item=>item.name)).size,200);
    assert.equal(new Set(sim.careers.map(item=>item.group)).size,20);
    assert.ok(api.startCareer(g));
    assert.ok(api.applyCareerJob(g,'Technology','42000','Atlas Software'));
    assert.equal(g.strategy.career.salary,42000);
    for(let i=0;i<3;i++) assert.ok(api.careerReview(g));
    assert.equal(g.strategy.career.experience,75);
    assert.ok(api.trainCareerSkill(g,'Leadership'));
    assert.ok(g.strategy.career.savings>=0);
    assert.ok(g.strategy.career.skills.includes('Leadership'));
    assert.deepEqual(reload(g),g);
});

test('investors dilute ownership, listing raises cash and share price tracks valuation',()=>{
    const g=start();
    assert.equal(api.listCompany(g),false);
    assert.ok(api.invest(g,0));
    assert.equal(g.strategy.ownership,90);
    assert.equal(g.finances.revenue,0);
    g.money=120000;
    assert.ok(api.listCompany(g));
    assert.equal(g.strategy.ownership,72);
    assert.equal(g.strategy.shares,1250);
    assert.equal(g.strategy.shareholders.reduce((a,b)=>a+b.percent,0)+g.strategy.ownership,100);
    assert.equal(api.invest(g,0),false);
    tick(g);
    assert.equal(g.strategy.sharePrice,sim.round(sim.valueOfCompany(g)/1250));
    assert.deepEqual(reload(g),g);
});
test('country entry, acquisition and design affect future trading',()=>{
    const g=start(), base=reload(g);
    g.money=10000000;
    assert.ok(api.enterCountry(g,0));
    assert.equal(api.enterCountry(g,0),false);
    assert.ok(api.setFeature(g,g.products[0],1));
    assert.equal(sim.productionFactor(g,g.products[0]),1.2);
    assert.ok(tick(g).sold > 0);
    assert.ok(api.acquire(base,0));
    assert.equal(base.products.length,2);
    assert.equal(api.acquire(base,0),false);
    tick(base);
    assert.equal(base.competitors[0].lastSold,0);
    assert.equal(sim.rankings(base).length,3);
    assert.deepEqual(reload(base),base);
});
test('supplier orders reserve space, arrive after lead time and refund failures',()=>{
    const g=start();
    api.chooseSupplier(g,1);
    assert.ok(api.orderSupply(g,g.products[0],100));
    assert.equal(api.orderSupply(g,g.products[0],151),false);
    g.products[0].active=false;
    tick(g);tick(g);
    assert.equal(g.products[0].stock,0);
    const saved=reload(g);
    assert.deepEqual(saved,g);
    tick(g);
    assert.equal(g.products[0].stock,100);
    const failed=reload(saved), cash=failed.money;
    sim.advance(failed,()=>0.99);
    assert.equal(failed.money,cash+1600);
    assert.equal(failed.products[0].stock,0);
});
test('contracts deliver from reserved stock before retail sales and account for cost',()=>{
    const g=start();
    assert.ok(sim.manufacture(g,g.products[0],25));
    assert.ok(api.bid(g,0,g.products[0].id));
    tick(g);tick(g);
    const w=tick(g);
    assert.equal(g.strategy.contracts[0].status,'Completed');
    assert.ok(w.news.some(n=>n.includes('Contract delivered')));
    assert.deepEqual(reload(g),g);
});
test('interviews produce trained hires and economy cycles affect costs',()=>{
    const g=start();
    assert.ok(api.interview(g,'Sales'));
    assert.ok(api.hireCandidate(g,0));
    assert.equal(g.employees.length,1);
    for(let i=0;i<4;i++) sim.advance(g,()=>0);
    assert.equal(g.strategy.cycle,'Recession');
    assert.equal(api.economyDemand(g),0.8);
    assert.ok(sim.productionFactor(g,g.products[0])>1);
    assert.deepEqual(reload(g),g);
});

test('public issues dilute existing holders and do not count as sales',()=>{
    const g=start();
    g.money=120000;
    assert.ok(api.listCompany(g));
    const ownership=g.strategy.ownership, revenue=g.finances.revenue, cash=g.money;
    const price=g.strategy.sharePrice;
    assert.ok(api.issueShares(g));
    assert.ok(g.strategy.ownership<ownership);
    assert.equal(g.strategy.shares,1350);
    assert.equal(g.money,sim.round(cash+100*price));
    assert.equal(g.finances.revenue,revenue);
    assert.deepEqual(reload(g),g);
});
test('previous loans retain their original weekly interest through economic changes',()=>{
    const g=sim.migrate({...start(), loan: { balance:5000, weeksLeft:12, rate:0.03 }});
    g.strategy.rates=6;
    assert.equal(sim.payment(g.loan).interest,150);
    g.strategy.rates=4;
    assert.equal(sim.payment(g.loan).interest,150);
    assert.deepEqual(reload(g),g);
    tick(g);
    assert.equal(sim.payment(g.loan).interest,137.5);
});
test('high contract bids may be rejected and can be retried',()=>{
    const g=start();
    const random=Math.random;
    try {
        Math.random=()=>0.99;
        assert.equal(api.bid(g,0,g.products[0].id,1.2),false);
        assert.equal(g.strategy.contracts[0].status,'Declined');
        assert.ok(api.bid(g,0,g.products[0].id,1));
    } finally { Math.random=random; }
});

test('simulated GBP exchange rates stay within bounds and update only when weeks advance', () => {
    const low = { EUR:0.73, USD:0.65, JPY:0.004, CNY:0.08, CAD:0.45, AUD:0.40, CHF:0.70, SEK:0.05,
        BRL:0.13, ARS:0.0007, CLP:0.00085, COP:0.00016, PEN:0.21, UYU:0.018, PYG:0.0001,
        ZAR:0.038, EGP:0.015, NGN:0.0005, KES:0.0055, MAD:0.075, GHS:0.048, ETB:0.012, TZS:0.00028, RWF:0.00062, XOF:0.00115,
        NZD:0.42, FJD:0.32, PGK:0.21, KRW:0.00055, INR:0.0085, SGD:0.54, MYR:0.16, THB:0.020, VND:0.000028, IDR:0.000045, PHP:0.012, TWD:0.022, HKD:0.095, MXN:0.035, GBP:1 };
    const high = { EUR:1.55, USD:1.38, JPY:0.0085, CNY:0.17, CAD:0.96, AUD:0.85, CHF:1.40, SEK:0.15,
        BRL:0.21, ARS:0.0018, CLP:0.00125, COP:0.00028, PEN:0.29, UYU:0.028, PYG:0.00016,
        ZAR:0.058, EGP:0.026, NGN:0.0009, KES:0.0085, MAD:0.105, GHS:0.078, ETB:0.022, TZS:0.00042, RWF:0.00082, XOF:0.00145,
        NZD:0.58, FJD:0.42, PGK:0.31, KRW:0.00075, INR:0.0125, SGD:0.68, MYR:0.22, THB:0.028, VND:0.000045, IDR:0.000070, PHP:0.018, TWD:0.030, HKD:0.105, MXN:0.055, GBP:1 };
    const g = start();
    sim.advance(g, () => 0);
    assert.deepEqual(g.strategy.exchangeRates,low);
    assert.deepEqual(reload(g).strategy.exchangeRates,low);
    assert.equal(sim.advance(g, () => 0.99, 'invalid'),null);
    assert.deepEqual(g.strategy.exchangeRates,low);
    sim.advance(g, () => 0.999999);
    assert.deepEqual(g.strategy.exchangeRates,high);
    assert.deepEqual(reload(g).strategy.exchangeRates,high);
    for (let i=0; i<250; i++) {
        const rates = api.rollExchangeRates(() => i/250);
        for (const code of Object.keys(low)) assert.ok(rates[code] >= low[code] && rates[code] <= high[code]);
    }
});

test('all seven markets charge local fees converted at the displayed weekly rate', () => {
    const g = start();
    g.money = 10000000;
    g.strategy.exchangeRates = api.rollExchangeRates(() => 0);
    assert.equal(api.countries.length, 7);
    assert.deepEqual(api.countries.filter(c => c.currency === 'EUR').map(c=>c.name), ['Ireland','France']);
    for (const [index, c] of api.countries.entries()) {
        const cost = sim.round(c.localCost * g.strategy.exchangeRates[c.currency]);
        assert.equal(api.marketQuote(g,c).cost, cost);
        const before = g.money;
        assert.ok(api.enterCountry(g, index));
        assert.equal(g.money, sim.round(before - cost));
        assert.equal(g.finances.transactions[0].amount, -cost);
        assert.equal(api.enterCountry(g, index), false);
    }
    assert.deepEqual(reload(g).strategy.countries,g.strategy.countries);
});

test('legacy and malformed rates recover safely and a price rise can prevent entry', () => {
    const g = sim.migrate({ products: [], money:16000, awards:{overseas:1},
        strategy:{ exchangeRates:{EUR:0, JPY:8, USD:null, CAD:0.55} } });
    assert.deepEqual(g.strategy.exchangeRates, {...api.rollExchangeRates(()=>0.5), CAD:0.55});
    g.strategy.exchangeRates = api.rollExchangeRates(()=>0.99999);
    assert.equal(api.enterCountry(g,0),false);
    g.strategy.exchangeRates = api.rollExchangeRates(()=>0);
    assert.ok(api.enterCountry(g,0));
    assert.equal(g.money,757.60);
});

test('career income accrues once per week and machine swaps survive reloads',()=>{
    const g=sim.migrate({name:'Arc',industry:'Technology',cities:['Amesbury'],products:[]});
    g.money=1000000;
    assert.ok(sim.expand(g,'Leeds'));
    assert.ok(api.applyCareerJob(g,'Operations',26000,sim.careers[199].name));
    assert.ok(api.buildFactory(g,'North','Workshop'));
    g.strategy.industrial.factories[0].layout.reverse();
    const saved=reload(g);
    tick(saved);
    assert.equal(saved.strategy.career.savings,500);
    assert.equal(saved.strategy.career.experience,25);
    assert.ok(api.trainCareerSkill(saved,'Finance'));
    assert.equal(api.trainCareerSkill(saved,'Finance'),false);
    assert.deepEqual(saved.strategy.industrial.factories[0].layout,['Packing','Assembly','Press']);
});

test('investment principal stays in market value and matures once with interest',()=>{
    let g=start();
    const value=sim.valueOfCompany(g);
    assert.ok(api.depositFinancialCash(g,500,52));
    assert.ok(api.buyCorporateBond(g,'Test bond',1000));
    assert.equal(sim.valueOfCompany(g),value);
    for(let i=0;i<51;i++) tick(g);
    g=reload(g);
    assert.equal(g.strategy.financial.deposits[0].weeks,1);
    tick(g);
    tick(g);
    assert.equal(g.strategy.financial.cashReserves,0);
    assert.equal(g.strategy.financial.bonds.length,0);
    assert.deepEqual(g.finances.transactions.filter(t=>/^(Test bond|Fixed-term deposit) (principal|interest)$/.test(t.description)).map(t=>t.amount),[60,1000,20,500]);
});

test('expansion panels honour selections and reject locked actions',async()=>{
    const game=start();
    game.money=1000000;
    let unlocked=true;
    const fields={careerType:'career-200',execRole:'CEO',execName:'Alex',deptName:'HR',deptAmount:'2500'};
    const ctx={
        game,sim,ExpansionAccess:{has:()=>unlocked},esc:String,cash:String,
        window:{matchMedia:()=>({matches:false})},finish:()=>{},byId:id=>({value:fields[id]})
    };
    require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../locations.js'),'utf8'),ctx);
    const click=(action,data={})=>ctx.locationAction({dataset:{action,...data}});
    assert.equal(ctx.careersPanel().match(/<option /g).length,200);
    await click('start-career');
    assert.equal(game.strategy.career.employer,sim.careers[199].name);
    await click('build-factory');
    assert.match(ctx.gameplayExpansionPanels(),/animateTransform/);
    await click('move-machine',{factory:'0',slot:'0'});
    assert.equal(game.strategy.industrial.factories[0].layout[0],'Assembly');
    await click('appoint');
    await click('budget');
    assert.equal(game.strategy.corporate.executives.CEO,'Alex');
    assert.equal(game.strategy.corporate.departments.HR,2500);
    unlocked=false;
    fields.execName='Blocked';
    const before=JSON.stringify(game);
    await click('appoint');
    await click('build-factory');
    await click('move-machine',{factory:'0',slot:'0'});
    assert.equal(JSON.stringify(game),before);
});
