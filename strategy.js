'use strict';

function strategyPage() {
    const s = game.strategy, api = sim.strategyAPI;
    const btn = (action, id, label, disabled = false) =>
        `<button class="secondary-button spaced" data-action="strategy-${action}" data-id="${id}" ${disabled || game.bankrupt ? 'disabled' : ''}>${label}</button>`;
    const card = (title, body) => `<article class="item-card"><h3>${esc(title)}</h3>${body}</article>`;
    const section = (title, description, cards) => `<section class="lower-section"><div class="section-heading">
        <h2>${title}</h2><p class="muted">${description}</p></div><div class="item-grid">${cards.join('')}</div></section>`;
    const equity = api.investors.map((o,i) => card(o.name, `<p class="muted">${cash(o.amount)} for ${o.percent}% ownership.</p>
        ${btn('invest',i,'Accept investment',s.listed || s.ownership-o.percent<50)}`));
    const overseas = sim.overseasUnlocked(game);
    const target = sim.formatTarget(sim.overseasTarget);
    const countryCards = api.countries.map((c,i) => {
        const { rate, cost } = api.marketQuote(game, c);
        const open = s.countries.includes(c.name);
        const local = new Intl.NumberFormat('en-GB', { style: 'currency', currency: c.currency });
        const product = game.products[0];
        const label = open ? 'Market open' : !overseas ? 'Locked until ' + target : game.money < cost ? 'Insufficient cash' : 'Enter market';
        return card(c.name, `<p class="muted">1 ${c.currency} = £${rate.toFixed(api.currencies[c.currency].digits)} · Week ${units(game.week)}</p>
            ${open ? '' : '<p>Entry ' + local.format(c.localCost) + ' · ' + cash(cost) + '</p>'}
            ${product ? '<p class="muted">' + esc(product.name) + ' · ' + local.format(product.price / rate) + ' at your list price</p>' : ''}
            <p class="muted">Extra 15% reach, plus 10% for ${esc(c.preference)}.</p>
            ${btn('country',i,label,!overseas || open || game.money < cost)}`);
    });
    const rivalCards = game.competitors.map((r,i) => card(r.name, `<p class="muted">${esc(r.strategy)} strategy ·
        ${units(r.lines)} products · ${cash(r.revenue)} lifetime sales.</p>
        ${btn('acquire',i,s.acquisitions.includes(r.id) ? 'Acquired' : 'Acquire · ' + cash(sim.strategyAPI.acquisitionPrice ? sim.strategyAPI.acquisitionPrice(game,i) : 0),s.acquisitions.includes(r.id)||game.money<api.acquisitionPrice(game,i))}`));
    const supplierCards = api.suppliers.map((v,i) => card(v.name, `<p class="muted">Unit cost ${Math.round(v.factor*100)}% of base ·
        ${v.weeks} weeks · ${Math.round(v.reliability*100)}% delivery reliability.</p>
        ${btn('supplier',i,s.supplier===i ? 'Selected' : 'Select supplier',s.supplier===i)}`));
    const products = game.products.map((p,i) => `<option value="${i}">${esc(p.name)} · ${units(p.stock)} in stock</option>`).join('');
    const featureCards = game.products.map((p,i) => card(p.name, `<p class="muted">Design · ${api.featureOptions[p.features].name}</p>
        ${api.featureOptions.map((f,j)=>btn('feature',i+'-'+j,f.name+' · '+Math.round(f.cost*100)+'% cost / '+Math.round(f.appeal*100)+'% appeal',p.features===j||p.stock>0)).join(' ')}
        <p class="muted">Sell existing stock before changing the design.</p>`));
    const contracts = api.contractOffers.map(o => card(o.name, `<p class="muted">${o.quantity} units · ${o.weeks} weeks ·
        ${Math.round((o.multiplier-1)*100)}% above list price. Deliver from stock on the due week.</p>`));
    return header('GROWTH &amp; OWNERSHIP','Company strategy') + `
        <section class="content-panel"><p class="eyebrow">OWNERSHIP</p><h2>Founder share · ${s.ownership.toFixed(2)}%</h2>
        <p class="muted">Investments and new public shares dilute your ownership. All markets and shares here are simulated.</p>
        ${s.shareholders.map(x=>`<p class="muted">${esc(x.name)} · ${x.percent.toFixed(2)}%</p>`).join('')}
        <p class="muted">${s.listed ? 'Listed · '+units(s.shares)+' shares · '+cash(s.sharePrice)+' per share' : 'Listing requires a £100,000 valuation and at least 60% founder ownership.'}</p>
        ${btn('list',0,s.listed ? 'Company listed' : 'List company',s.listed||s.ownership<60||sim.valueOfCompany(game)<100000)}
        ${s.listed ? btn('issue',0,'Issue 100 shares',s.ownership<50||s.sharePrice<=0) : ''}
        <p class="muted">Economic cycle · ${esc(s.cycle)} · inflation ${s.inflation}% · benchmark rate ${s.rates}% · price index ${s.index.toFixed(2)}</p></section>
        ${section('Private investment','Accept funding in exchange for a stake.',equity)}
        <div id="internationalMarkets">
            ${section('International markets','Simulated rates change each week and affect the entry fee in pounds.' +
                (overseas ? '' : ' Reach ' + target + ' in company value to enter new markets. Current value ' + cash(sim.valueOfCompany(game)) + '.'),countryCards)}
        </div>
        ${section('Takeovers','Acquire a rival and its product range. Each acquisition adds 10% to reach.',rivalCards)}
        ${section('Suppliers','Choose a supplier for new orders. Failed deliveries are refunded.',supplierCards)}
        <section class="content-panel"><h2>Supply orders</h2>
        ${s.orders.map(o=>`<p class="muted">${units(o.quantity)} units · ${o.weeks} weeks left · ${cash(o.cost)}</p>`).join('')||'<p class="muted">No deliveries pending.</p>'}
        ${products ? `<form id="strategyOrder" class="setup-panel" novalidate><label for="sProduct">Product</label><select id="sProduct">${products}</select>
            <label for="sQty">Units</label><input id="sQty" type="number" min="1" step="1" value="25">
            <button>Place supplier order</button><p id="errorMessage" role="alert"></p></form>` : 'Launch a product first.'}</section>
        ${section('Product customisation','Design changes affect new production costs and customer demand.',featureCards)}
        ${section('Business contracts','Fixed-price offers. Stock is reserved automatically for accepted contracts.',contracts)}
        ${products ? `<form id="strategyBid" class="setup-panel" novalidate><label for="cProduct">Product</label><select id="cProduct">${products}</select>
            <label for="cOffer">Contract</label><select id="cOffer">${api.contractOffers.map((o,i)=>`<option value="${i}">${o.name}</option>`).join('')}</select>
            <label for="cMarkup">Bid price</label><select id="cMarkup">
                <option value="1">Standard offer · guaranteed acceptance</option>
                <option value="1.1">10% higher · 75% acceptance</option>
                <option value="1.2">20% higher · 45% acceptance</option></select>
            <button>Submit bid</button><p id="errorMessage" role="alert"></p></form>` : ''}
        <section class="content-panel"><h2>Contract history</h2>${s.contracts.map(c=>`<p class="muted">${esc(game.products.find(p=>p.id===c.product)?.name||'Product')}
            · ${c.quantity} units · Week ${c.due} · ${esc(c.status)}</p>`).join('')||'<p class="muted">No contracts yet.</p>'}</section>
        <section class="content-panel"><h2>Departments and hiring interviews</h2><p class="muted">Choose a department for each interview. Pay £150 per candidate. Managers improve other staff effectiveness.</p>
        <div class="button-row">${Object.keys(sim.salaries).map((r,i)=>btn('interview',i,esc(r))).join('')}</div>
        ${s.interviews.map((c,i)=>`<p class="muted">${esc(c.name)} · ${esc(c.role)} · Score ${c.score} · ${cash(c.salary)}/week
            ${btn('candidate',i,'Hire candidate')}</p>`).join('')}</section>`;
}

function strategyOrder() {
    const p = game.products[Number(value('sProduct'))];
    if (!sim.strategyAPI.orderSupply(game,p,Number(value('sQty')))) return formError('Check quantity, available space and cash.');
    finish('strategy','Supplier order placed.');
}
function strategyBid() {
    const before = game.strategy.contracts.length;
    const accepted = sim.strategyAPI.bid(game,Number(value('cOffer')),game.products[Number(value('cProduct'))]?.id,Number(value('cMarkup')));
    if (game.strategy.contracts.length === before) return formError('This product already has an active contract.');
    finish('strategy',accepted ? 'Contract accepted. Deliver stock by the deadline.' : 'Bid declined. Try a lower bid.');
}
function strategyAction(el) {
    const api = sim.strategyAPI, id = Number(el.dataset.id), action = el.dataset.action.slice(9);
    const apply = (title,copy,fn) => ask(title,copy,'Confirm',()=> {
        if (fn()) finish('strategy','Change saved.');
        else noticeError();
    });
    const noticeError = () => message('notice','This action is unavailable. Check cash and requirements.','error');
    if (action==='feature') {
        const [i,j]=el.dataset.id.split('-').map(Number);
        return apply('Change product design?','This changes future production costs and demand.',()=>api.setFeature(game,game.products[i],j));
    }
    if (action==='invest') {
        const o=api.investors[id];
        return apply('Accept '+o.name+'?',cash(o.amount)+' in exchange for '+o.percent+'% ownership.',()=>api.invest(game,id));
    }
    if (action==='issue') return apply('Issue 100 shares?',cash(100*game.strategy.sharePrice)+' raised at the current simulated price. Existing owners will be diluted.',()=>api.issueShares(game));
    if (action==='list') return apply('List your company?','Issue 250 new simulated shares. Existing ownership is diluted by 20%.',()=>api.listCompany(game));
    if (action==='country') {
        const country = api.countries[id];
        const {cost} = api.marketQuote(game, country);
        return apply('Enter ' + country.name + '?', 'Pay ' + cash(cost) + ' at this week’s rate. You will have ' +
            cash(game.money - cost) + ' left.', () => api.enterCountry(game,id));
    }
    if (action==='acquire') return apply('Acquire '+game.competitors[id].name+'?',cash(api.acquisitionPrice(game,id))+' for the business and its product range.',()=>api.acquire(game,id));
    if (action==='supplier') return apply('Change supplier?','Existing orders keep their original terms.',()=>api.chooseSupplier(game,id));
    if (action==='interview') return apply('Arrange interview?','Pay £150 for a candidate.',()=>api.interview(game,Object.keys(sim.salaries)[id]));
    if (action==='candidate') return apply('Hire candidate?','Weekly wages begin on the next trading week.',()=>api.hireCandidate(game,id));
}
