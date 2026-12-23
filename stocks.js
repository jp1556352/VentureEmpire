'use strict';

function stocksPage() {
    const api = sim.strategyAPI;
    const s = game.strategy;
    const portfolio = api.portfolioRows(game);
    const quotes = api.stockMarket(game);
    const holdings = new Map(portfolio.map(h => [h.id, h]));
    const totalValue = api.portfolioValue(game);
    const cost = sim.round(portfolio.reduce((sum,h) => sum + h.cost, 0));
    const gain = sim.round(totalValue - cost);
    const rows = quotes.map(q => {
        const h = holdings.get(q.id);
        const available = q.shares - (h?.quantity || 0);
        const max = Math.min(available, Math.floor(sim.transferableCash(game) / q.price));
        return `<article class="item-card">
            <div class="item-card-heading"><h3>${esc(q.name)}</h3><span class="status status-live">AI company</span></div>
            <div class="detail-grid compact-grid">${detail('Share price',cash(q.price))}${detail('Shares owned',units(h?.quantity || 0))}</div>
            <label for="stockBuy-${esc(q.id)}">Shares to buy</label>
            <input id="stockBuy-${esc(q.id)}" type="number" min="1" max="${Math.max(1, max)}" step="1" value="1">
            <button class="secondary-button" data-action="stock-buy" data-id="${esc(q.id)}" ${!max || game.bankrupt || sim.purchasesFrozen(game.week) ? 'disabled' : ''}>Buy shares</button>
        </article>`;
    }).join('');
    const owned = portfolio.map(h => `<article class="item-card">
        <div class="item-card-heading"><h3>${esc(h.name)}</h3>${!h.active ? '<span class="status status-paused">Exited market</span>' : ''}</div>
        <div class="detail-grid compact-grid">${detail('Shares',units(h.quantity))}${detail('Share price',cash(h.price))}${detail('Market value',cash(h.value))}${detail('Unrealised gain / loss',cash(h.gain))}</div>
        <label for="stockSell-${esc(h.id)}">Shares to sell</label><input id="stockSell-${esc(h.id)}" type="number" min="1" max="${h.quantity}" step="1" value="1">
        <button class="secondary-button" data-action="stock-sell" data-id="${esc(h.id)}" ${game.bankrupt ? 'disabled' : ''}>Sell shares</button>
    </article>`).join('');
    return header('COMPANY INVESTMENTS','Stock exchange') + `
        <section class="content-panel"><h2>Your portfolio</h2>
            <div class="detail-grid">${detail('Available local cash',cash(sim.transferableCash(game)))}${detail('Current portfolio value',cash(totalValue))}${detail('Original purchase cost',cash(cost))}${detail('Unrealised gain / loss',cash(gain))}</div>
            <p class="muted">All stocks are fictional AI companies. Prices reflect their weekly sales, reputation and product range. Restricted branch grants cannot be used. Holdings are shared across your branches; purchase and sale cash uses the current branch.</p>
        </section>
        <section class="content-panel"><div class="item-card-heading"><h2>${esc(game.name)} · ${s.listed ? 'PLC' : 'Ltd'}</h2><span class="status ${s.listed ? 'status-live' : 'status-paused'}">${s.listed ? 'Listed' : 'Private'}</span></div>
            ${s.listed ? `<div class="detail-grid compact-grid">${detail('Shares issued',units(s.shares))}${detail('Share price',cash(s.sharePrice))}${detail('Founder ownership',s.ownership.toFixed(2)+'%')}</div>` :
            '<p class="muted">You can voluntarily become a public limited company when your valuation reaches £100,000 and founder ownership is at least 60%.</p>'}
            ${s.listed ? `<button class="secondary-button" data-action="stock-issue" ${game.bankrupt || s.ownership*s.shares/(s.shares+100)<50 || s.sharePrice<=0 ? 'disabled' : ''}>Issue 100 shares</button>` :
            `<button class="secondary-button" data-action="stock-list" ${game.bankrupt || s.ownership<60 || sim.valueOfCompany(game)<100000 ? 'disabled' : ''}>List company as a PLC</button>`}
            <p class="muted"><a href="#strategy">View ownership and shareholders</a></p>
        </section>
        <section class="lower-section"><h2>Your holdings</h2><div class="item-grid">${owned || '<p class="muted">No shares owned yet.</p>'}</div></section>
        <section class="lower-section"><h2>Listed AI companies</h2><div class="item-grid">${rows || '<p class="muted">No active listings.</p>'}</div></section>`;
}

function stockAction(el) {
    if (!game || location.hash !== '#stocks') return;
    const api = sim.strategyAPI;
    if (el.dataset.action === 'stock-list') {
        return ask('List your company as a PLC?', 'Issue 250 new simulated shares. Existing ownership is diluted by 20%.', 'List company', () => {
            if (api.listCompany(game)) finish('stocks','Your company is now listed as a PLC.');
            else message('notice','Listing requirements are not met.','error');
        });
    }
    if (el.dataset.action === 'stock-issue') {
        return ask('Issue 100 new shares?', cash(100 * game.strategy.sharePrice) + ' raised at the current price. Existing ownership will be diluted.', 'Issue shares', () => {
            if (api.issueShares(game)) finish('stocks','100 new shares issued.');
            else message('notice','Share issue unavailable. Check ownership and current share price.','error');
        });
    }
    const side = el.dataset.action === 'stock-buy' ? 'buy' : el.dataset.action === 'stock-sell' ? 'sell' : '';
    if (!side) return;
    const id = el.dataset.id;
    const quote = (side === 'buy' ? sim.strategyAPI.stockMarket(game) : sim.strategyAPI.portfolioRows(game)).find(q => q.id === id);
    const qty = Number(byId((side === 'buy' ? 'stockBuy-' : 'stockSell-') + id)?.value);
    if (!quote || !Number.isSafeInteger(qty) || qty < 1 || qty > 1000) return message('notice','Enter a valid whole number of shares.','error');
    if (side === 'buy' && (sim.round(qty * quote.price) > sim.transferableCash(game) || qty + (game.strategy.portfolio.find(h => h.id === id)?.quantity || 0) > quote.shares)) return message('notice','Check available unrestricted cash and shares.','error');
    if (side === 'sell' && qty > quote.quantity) return message('notice','You cannot sell more shares than you own.','error');
    const total = sim.round(qty * quote.price);
    ask((side === 'buy' ? 'Buy ' : 'Sell ') + units(qty) + ' shares?', quote.name + ' · ' + cash(quote.price) + ' per share · ' + cash(total) + ' total.', side === 'buy' ? 'Buy shares' : 'Sell shares', () => {
        const updated = (side === 'buy' ? sim.strategyAPI.stockMarket(game) : sim.strategyAPI.portfolioRows(game)).find(q => q.id === id);
        if (!updated || updated.price !== quote.price || !sim.strategyAPI.tradeStock(game, id, qty, side)) return message('notice','The trade is unavailable or the price changed. Check the current quote.','error');
        finish('stocks', units(qty) + ' shares ' + (side === 'buy' ? 'purchased' : 'sold') + ' · ' + cash(total) + '.');
    });
}
