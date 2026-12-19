'use strict';

function warehousePage() {
    const used = sim.stocked(game);
    const capacity = sim.capacity(game);
    const cost = sim.warehousePrice(game);
    const cards = game.products.map(p => `<article class="item-card">
        <div class="item-card-heading"><h3>${esc(p.name)}</h3><span class="status ${p.stock ? 'status-live' : ''}">${units(p.stock)} in stock</span></div>
        <div class="detail-grid compact-grid">
            ${detail('Stock value', cash(p.stockValue))}${detail('Last week', units(p.lastSold) + ' sold')}
            ${detail('Missed orders', units(p.missed), p.missed ? 'negative' : '')}
            ${detail('When empty', p.stockOnly ? 'Stop selling' : 'Make to order')}
        </div>
        <div class="button-row"><button class="secondary-button" data-action="stock-mode" data-id="${esc(p.id)}">
            ${p.stockOnly ? 'Allow orders when empty' : 'Sell stock only'}</button></div>
    </article>`);
    return header('SUPPLY &amp; STORAGE', 'Warehouse') + `
        <section class="content-panel">
            <p class="eyebrow">STORAGE</p><h2>${units(used)} of ${units(capacity)} spaces used</h2>
            <progress aria-label="Warehouse space used" value="${used}" max="${capacity}"></progress>
            <div class="detail-grid">${detail('Stock value', cash(sim.inventory(game)))}
                ${detail('Available cash', cash(game.money))}${detail('Free spaces', units(capacity - used))}</div>
            <button class="secondary-button spaced" data-action="warehouse-upgrade" ${game.money < cost ? 'disabled' : ''}>Add 250 spaces · ${cash(cost)}</button>
        </section>
        ${cards.length ? `<form class="setup-panel" id="batch" novalidate>
            <h2>Make a batch</h2><p class="muted">Pay up front to save ${sim.batchDiscount(game)}% on production. Orders use stored units first.
            By default, extra units are made to order at the normal cost.</p>
            <label for="batchItem">Product</label><select id="batchItem">
                ${game.products.map((p, i) => `<option value="${i}">${esc(p.name)} · ${units(p.stock)} in stock</option>`).join('')}
            </select>
            <label for="batchSize">Units to make</label>
            <input type="number" min="1" step="1" max="${capacity - used}" value="${Math.min(25, capacity - used)}" id="batchSize">
            <p id="batchGuide" class="muted preview" aria-live="polite"></p>
            <button>Manufacture batch</button><p id="errorMessage" role="alert"></p>
        </form>
        <section class="lower-section"><div class="section-heading"><h2>Stock by product</h2></div>
            <div class="item-grid">${cards.join('')}</div></section>` :
        '<section class="content-panel">Launch a product to start manufacturing.<br><button data-action="new-product">Develop a product ↗</button></section>'}`;
}

function batchGuide() {
    const p = game.products[Number(byId('batchItem').value) || 0];
    const n = Number(byId('batchSize').value);
    const free = sim.capacity(game) - sim.stocked(game);
    byId('batchGuide').textContent = !free ? 'Warehouse full. Sell some stock or add more space.'
        : !Number.isInteger(n) || n < 1 || n > free ? 'Choose a whole number from 1 to ' + units(free) + '.'
        : 'Batch cost ' + cash(sim.batchCost(game, p, n)) + ' · You will have ' + units(p.stock + n) + ' in stock.';
}

function orderBatch() {
    const p = game.products[Number(value('batchItem'))];
    const n = Number(value('batchSize'));
    if (!sim.manufacture(game, p, n)) return formError('Check your available cash and free spaces. Enter a whole number of units.');
    finish('warehouse', 'Added ' + units(n) + ' units of ' + p.name + ' to stock.');
}

function cashWarning() {
    if (game.bankrupt) return `<div class="notice error"><strong>Bankrupt · Trading has stopped</strong>
        <p>The company ended three weeks in a row below £0. Review your finances or <a href="#business">start over in My Business</a>. Your records are still available.</p></div>`;
    if (sim.totalCash(game) < 0 || game.deficitWeeks) {
        return `<div class="notice error">Weeks ending below £0 across all pots · ${game.deficitWeeks}/3.
            Finish this week with at least £0 combined to clear the warning. <a href="#finances">Review cash and loans</a></div>`;
    }
    if (game.money < 0) return `<div class="notice error">This location is below £0.
        <a href="#locations">Move money from the shared pot</a> to cover the shortfall.</div>`;
    return '';
}

function bankPanel() {
    const borrower = Object.keys(game.otherLocations).find(name => game.otherLocations[name].loan);
    if (borrower) return `<section class="content-panel"><h2>Business loan</h2>
        <p class="muted">One loan per company. <a href="#locations">Swap location</a> to ${esc(borrower)} to manage it.</p></section>`;
    const loan = game.loan;
    const due = sim.payment(loan);
    return `<section class="content-panel"><p class="eyebrow">BANKING</p>
        <h2>${loan ? 'Outstanding loan' : 'Business loans'}</h2>
        <p class="muted">One loan at a time. New loans charge ${(sim.loanRate(game)*100).toFixed(2)}% per week. Each week you repay part of the amount borrowed plus a fixed rate on the outstanding balance. New loans use the current economy rate.
            Three consecutive weeks with negative combined cash across all pots cause bankruptcy.</p>
        ${loan ? `<div class="detail-grid compact-grid">
                ${detail('Outstanding',cash(loan.balance))}${detail('Weeks left', loan.weeksLeft)}
                ${detail('Next payment', cash(due.total))}${detail('Interest included',cash(due.interest))}
            </div>
            <button data-action="payoff" ${game.money < loan.balance ? 'disabled' : ''}>Pay off loan · ${cash(loan.balance)}</button>`
        : game.bankrupt ? '' : `<div class="offers">${sim.loanOffers.map((offer,i) => {
            const payment = sim.payment({ balance: offer.amount, weeksLeft: offer.weeks, rate: sim.loanRate(game) });
            return `<div><h3>${cash(offer.amount)}</h3><p class="muted">${offer.weeks} weeks<br>First payment ${cash(payment.total)}</p>
                <button class="secondary-button spaced" data-action="borrow" data-id="${i}">Borrow £${units(offer.amount)}</button></div>`;
        }).join('')}</div>`}
    </section>`;
}

function achievementsPage() {
    const total = sim.milestones.length;
    const count = Object.keys(game.awards).length;
    const cards = sim.milestones.map(m => {
        const earned = game.awards[m.id];
        const progress = Math.max(0, Math.min(100, m.read(game) * 100 / m.target));
        return `<article class="item-card ${earned ? 'player-card' : ''}">
            <div class="item-card-heading"><h3>${m.title}</h3><span class="status ${earned ? 'status-live' : ''}">
                ${earned ? '✓ Week ' + earned : Math.floor(progress) + '%'}</span></div>
            <p class="muted">${m.goal}</p>
            <progress aria-label="${m.goal}" value="${earned ? 100 : progress}" max="100"></progress>
        </article>`;
    });
    return header('COMPANY MILESTONES', 'Achievements') + `
        <section class="content-panel"><p class="eyebrow">YOUR PROGRESS</p>
            <h2>${count} of ${total} unlocked</h2><p class="muted">Once you earn a milestone, it stays with this company.</p>
        </section>
        <section class="lower-section item-grid">${cards.join('')}</section>`;
}

function marketAlert() {
    const event = sim.events[game.event];
    return `<div class="notice"><strong>Week ${game.week} · ${event.name}</strong> &nbsp; ${event.description}</div>`;
}

function researchPanel(p) {
    const offer = sim.researchOffer(game, p);
    const completed = sim.upgrades.slice(0, p.tier).map(item => item.name);
    return `<div class="description-block"><span>Research &amp; development · ${p.tier}/${sim.upgrades.length}</span>
        ${completed.length ? `<p class="positive">✓ ${completed.join(' · ')}</p>` : ''}
        ${!offer ? '<p>All upgrades unlocked.</p>' : `<p><strong>${offer.name}</strong> · ${offer.effect}</p>
        ${p.research ? `<p>In progress · ${p.research} ${p.research === 1 ? 'week' : 'weeks'} left</p>` :
            `<button class="secondary-button spaced" data-action="research" data-id="${esc(p.id)}" ${game.money < offer.cost ? 'disabled' : ''}>
                Research · ${cash(offer.cost)} · ${offer.weeks} ${offer.weeks === 1 ? 'week' : 'weeks'}</button>`}`}
        </div>`;
}

function planWeek() {
    const week = game.week;
    const locationCount = sim.locationNames(game).length;
    const event = sim.events[game.event];
    const committed = sim.round(sim.payroll(game) + sim.payment(game.loan).total);
    const active = game.products.some(p => p.active);
    dialog.className = 'plan-week';
    dialog.innerHTML = `<form class="setup-panel">
        <p class="eyebrow">WEEK ${week} · TRADING PLAN</p>
        <h2 id="dialogTitle">How will you trade?</h2>
        <p class="muted"><strong>${esc(game.activeLocation)} · ${event.name}</strong> · ${event.description}</p>
        <div class="detail-grid compact-grid">${detail('Local pot', cash(game.money))}${detail('Local wages &amp; loan due', cash(committed))}</div>
        ${active ? '' : '<p class="negative preview">No products are active here. Local wages, loans and campaigns will still run.</p>'}
        ${game.deficitWeeks === 2 ? '<p class="negative preview">Another week below £0 across all pots will end this business.</p>' : ''}
        <p class="muted preview">${locationCount > 1 ?
            `This plan applies to all ${locationCount} locations for one week. Each has its own event. Any plan fee comes out of the ${esc(game.activeLocation)} pot once.` :
            `Choose a plan to finish week ${week}. Each choice lasts one week.`}</p>
        ${sim.decisions(game).map(plan => `
            <button class="option" type="submit" value="${plan.id}" ${plan.cost && plan.cost > game.money ? 'disabled' : ''}>
                <strong>${plan.label}</strong><span>${plan.detail}</span></button>`).join('')}
        <button type="button" class="secondary-button spaced" id="cancel" autofocus>Cancel</button>
    </form>`;
    byId('cancel').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = event => {
        event.preventDefault();
        if (game.week !== week || !event.submitter || !dialog.open) return;
        const result = sim.advance(game, Math.random, event.submitter.value);
        if (result) finish('dashboard');
    };
    dialog.showModal();
}
