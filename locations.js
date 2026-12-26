'use strict';

function locationType(name) {
    if (name === sim.headquarters(game)) return 'UK headquarters';
    return game.cities.includes(name) ? 'UK branch' : 'Overseas branch';
}

function updateLocationsNav() {
    const locked = !game || !sim.locationsUnlocked(game);
    byId('locationLock').hidden = !locked;
    byId('locationsNav').title = locked ? 'Unlocks at ' + sim.formatTarget(sim.ukTarget) + ' company value' : 'Manage locations';
}

function expansionProgress(title, target) {
    const current = sim.valueOfCompany(game);
    return `<div class="unlock-progress">
        <div class="item-card-heading"><h2>${title}</h2><span class="lock-label">Locked</span></div>
        <p class="muted">Unlocks at <strong>${sim.formatTarget(target)}</strong> company value</p>
        <progress aria-label="${title}" value="${current}" max="${target}"></progress>
        <div class="item-card-heading"><strong>${cash(target - current)} to go</strong>
            <span>${Math.floor(current * 100 / target)}%</span></div>
    </div>`;
}

function localQuote(country) {
    const api = sim.strategyAPI;
    const {rate} = api.marketQuote(game, country);
    const local = new Intl.NumberFormat('en-GB', { style: 'currency', currency: country.currency });
    const product = game.products[0];
    return `1 ${country.currency} = £${rate.toFixed(api.currencies[country.currency].digits)}${product ?
        ' · ' + esc(product.name) + ' at ' + local.format(product.price / rate) : ''}`;
}

function activeLocationPanel() {
    const name = game.activeLocation;
    const others = sim.locationNames(game).filter(n => n !== name);
    const country = sim.strategyAPI.countries.find(c => c.name === name) ||
        sim.regionalCities.find(c => c.name === name);
    return `<section class="content-panel current-site">
        <div>
            <p class="eyebrow">MANAGING NOW</p>
            <h2>${esc(name)}</h2>
            <p class="muted">${locationType(name)} · ${sim.events[game.event].name} · ${esc(game.difficulty)} difficulty · ${sim.taxRate(game)}% tax</p>
            ${country ? `<p class="muted">${localQuote(country)}</p>` : ''}
        </div>
        ${others.length ? `<div class="swap-controls">
            <div><label for="swapTarget">Switch to</label>
                <select id="swapTarget">${others.map(n => `<option value="${esc(n)}">${esc(n)} · ${locationType(n)}</option>`).join('')}</select></div>
            <button data-action="swap-location">Swap location</button>
        </div>` : ''}
    </section>`;
}

function potsPanel() {
    const withdraw = sim.transferableCash(game) <= 0 && game.sharedMoney > 0;
    const branches = sim.locationNames(game).filter(n => n !== game.activeLocation);
    return `<section class="content-panel pots-panel">
        <div class="balances">
            <div><p class="eyebrow">${esc(game.activeLocation)} pot</p><strong class="${game.money < 0 ? 'negative' : ''}">${cash(game.money)}</strong></div>
            <div><p class="eyebrow">Shared pot</p><strong>${cash(game.sharedMoney)}</strong></div>
            <div><p class="eyebrow">Restricted opening funds</p><strong>${cash(game.restrictedCash)}</strong></div>
        </div>
        <p class="muted">Sales and costs use the local pot. Every new branch receives £50,000 for local operations; unused grant money cannot be moved to any other pot. Transferable from this branch: <strong>${cash(sim.transferableCash(game))}</strong>.</p>
        <form id="transfer" novalidate>
            <div><label for="transferAmount">Amount (£)</label>
                <input id="transferAmount" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0.00" required></div>
            <div><label for="transferDirection">Move to</label>
                <select id="transferDirection">
                    <option value="deposit">From ${esc(game.activeLocation)} to shared pot</option>
                    <option value="withdraw" ${withdraw ? 'selected' : ''}>From shared pot to ${esc(game.activeLocation)}</option>
                    ${branches.map(n => `<option value="branch:${esc(n)}">${esc(n)} · ${cash(sim.locationStateFor(game,n).money)}</option>`).join('')}
                </select></div>
            <button class="secondary-button">Move money</button>
        </form>
        <p id="transferError" class="negative" role="alert"></p>
    </section>`;
}

function ukPanel() {
    const naming = game.cities.length < game.expansions + 1;
    const remaining = sim.ukCities.filter(city => !game.cities.includes(city));
    if (!naming && !sim.ukUnlocked(game)) return expansionProgress('UK branches', sim.ukTarget);
    if (!remaining.length) return '<h2>UK branches</h2><p class="muted">You operate in every available UK city.</p>';
    if (naming && game.activeLocation !== sim.headquarters(game)) {
        return '<h2>UK branches</h2><p class="muted">Swap to headquarters to name your existing locations.</p>';
    }
    const cost = sim.expansionCost(game);
    const sale = !naming && sim.branchSaleActive(game);
    const label = !game.cities.length ? 'Headquarters' : naming ? 'Existing branch' : 'New branch';
    return `<h2>${naming ? 'Choose your city' : 'UK branches'}</h2>
        <p class="muted">${naming ? 'Choose a city for your existing location at no cost.' :
            'Each new UK branch adds 12% of base demand. Your current bonus is +' + game.expansions * 12 + '%.'}</p>
        ${sale ? '<p class="positive">Flash sale · One UK branch costs £20,000 this week.</p>' : ''}
        <label for="branchCity">${label}</label>
        <select id="branchCity"><option value="">Choose a UK city</option>${options(sale && game.branchSaleCity ? remaining.filter(city => city === game.branchSaleCity) : remaining)}</select>
        <button class="secondary-button" data-action="${naming ? 'name-location' : 'expand'}" ${!naming && cost > sim.transferableCash(game) ? 'disabled' : ''}>
            ${naming ? 'Set location' : 'Open branch · ' + cash(cost)}</button>
        ${!naming && cost > sim.transferableCash(game) ? `<p class="muted">You need another ${cash(cost - sim.transferableCash(game))} in unrestricted local funds.</p>` : ''}
        <p id="errorMessage" role="alert"></p>`;
}

function marketPreview(index) {
    const c = sim.strategyAPI.countries[index];
    const { cost } = sim.strategyAPI.marketQuote(game, c);
    const fee = new Intl.NumberFormat('en-GB', {style:'currency', currency:c.currency}).format(c.localCost);
    return `<p class="muted">${fee} entry · ${localQuote(c)}<br>Extra 15% reach, plus 10% for ${esc(c.preference)}.</p>
        <button class="secondary-button" data-action="enter-country" data-id="${index}" ${cost > sim.transferableCash(game) || game.bankrupt ? 'disabled' : ''}>
            Enter market · ${cash(cost)}</button>
        ${cost > sim.transferableCash(game) ? `<p class="muted">You need another ${cash(cost - sim.transferableCash(game))} in unrestricted local funds.</p>` : ''}`;
}

let selectedContinent = 'europe';
let selectedExpansionCity = '';
const cityForRegion = (region, id) => region?.cities.find(city => city.id === id);
function expansionPreview(packId, cityId) {
    const region = sim.expansionRegion(packId);
    const city = cityForRegion(region, cityId);
    if (!city) return '<p class="muted">Choose a city to view its market costs.</p>';
    const quote = sim.strategyAPI.marketQuote(game, {currency: city.currency, localCost: city.entryFee});
    const local = new Intl.NumberFormat('en-GB', {style: 'currency', currency: city.currency});
    const opened = game.strategy[region.saveKey].includes(city.id);
    const currentPack = sim.regionalCities.find(item => item.name === game.activeLocation)?.packId;
    const available = ExpansionAccess.has(packId) && (!currentPack || ExpansionAccess.has(currentPack)) && sim.overseasUnlocked(game) && !sim.purchasesFrozen(game.week) &&
        !opened && !game.bankrupt && quote.cost <= sim.transferableCash(game);
    return `<p class="muted">${local.format(city.entryFee)} entry · ${localQuote(city)}<br>
        Operating costs ×${city.operatingCost.toFixed(2)} · Wages ×${city.wages.toFixed(2)} · Local tax ×${city.tax.toFixed(2)} · Market growth ×${city.growth.toFixed(2)}.</p>
        <button class="secondary-button" data-action="enter-expansion-city" data-pack="${packId}" data-id="${city.id}" ${available ? '' : 'disabled'}>Enter market · ${cash(quote.cost)}</button>
        ${opened ? '<p class="muted">This branch is already open.</p>' :
          quote.cost > sim.transferableCash(game) ? `<p class="muted">You need another ${cash(quote.cost - sim.transferableCash(game))} in unrestricted local funds.</p>` : ''}`;
}
function continentPanel() {
    const access = ExpansionAccess.snapshot();
    if (!access.checked && !access.loading) void ExpansionAccess.check().then(() => {
        if (location.hash === '#locations') navigate('locations');
    });
    const region = sim.expansionRegion(selectedContinent) || sim.expansionRegions[0];
    const pack = ExpansionCatalog.packs.find(item => item.id === region.id);
    const unlocked = ExpansionAccess.has(region.id);
    const overseas = sim.overseasUnlocked(game);
    const opened = new Set(game.strategy[region.saveKey]);
    const available = region.cities.filter(city => !opened.has(city.id));
    if (!available.some(city => city.id === selectedExpansionCity)) selectedExpansionCity = available[0]?.id || '';
    const status = access.test.includes(region.id) ? 'Development test access · temporary' :
        access.owned.includes(region.id) ? 'Owned · permanent access' :
        access.loading || !access.checked && !access.error ? 'Checking account access…' : 'Coming Soon · View only';
    return `<section class="content-panel europe-panel continent-panel">
        <div class="item-card-heading"><div><p class="eyebrow">CONTINENT EXPANSIONS</p><h2>Expansion markets</h2></div>
        <span class="lock-label">${unlocked ? 'Unlocked' : 'Coming Soon'}</span></div>
        <label for="continentExpansion">Select a continent expansion</label>
        <select id="continentExpansion">${sim.expansionRegions.map(r => `<option value="${r.id}" ${r.id === region.id ? 'selected' : ''}>${esc(r.name)} · ${ExpansionAccess.has(r.id) ? 'Unlocked' : 'Coming Soon'}</option>`).join('')}</select>
        <div class="continent-market-heading"><h2>${esc(region.name)} markets</h2><p class="muted">${esc(status)} · ${cash(pack.priceMinor/100)} planned price</p></div>
        ${!overseas ? `<p class="muted">Requires ${sim.formatTarget(sim.overseasTarget)} company value.</p>` : ''}
        ${available.length ? `<label for="expansionCity">Choose ${region.id === 'antarctica' ? 'an operation' : 'a city'}</label>
        <select id="expansionCity">${available.map(city => `<option value="${city.id}" ${selectedExpansionCity === city.id ? 'selected' : ''}>${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</option>`).join('')}</select>
        <div id="expansionPreview">${expansionPreview(region.id, selectedExpansionCity)}</div>` : '<p class="muted">All locations in this expansion are open.</p>'}
        <div class="europe-city-grid">${region.cities.map(city => `<div class="europe-city ${opened.has(city.id) ? 'open' : unlocked ? '' : 'locked'}">
            <strong>${esc(city.name)}</strong><span>${esc(city.country)} · ${esc(city.currency)}</span>
            <span>${opened.has(city.id) ? 'Open' : !unlocked ? 'Pack locked' : !overseas ? 'Requires ' + sim.formatTarget(sim.overseasTarget) : 'Available'}</span>
        </div>`).join('')}</div>
    </section>`;
}
function overseasPanel() {
    if (!sim.overseasUnlocked(game)) return expansionProgress('Overseas', sim.overseasTarget);
    const api = sim.strategyAPI;
    const available = api.countries.map((c,i) => i).filter(i => !game.strategy.countries.includes(api.countries[i].name));
    if (!available.length) return '<h2>Overseas</h2><p class="muted">You operate in every available overseas market.</p>';
    return `<h2>Overseas</h2>
        <p class="muted">Entry prices change each week with simulated exchange rates.</p>
        <label for="newCountry">New market</label>
        <select id="newCountry">${available.map(i => `<option value="${i}">${api.countries[i].name} · ${cash(api.marketQuote(game, api.countries[i]).cost)}</option>`).join('')}</select>
        <div id="marketPreview">${marketPreview(available[0])}</div>`;
}

function locationsPage() {
    const open = sim.locationsUnlocked(game);
    const needsCity = game.cities.length < game.expansions + 1;
    return header('COMPANY VALUE · ' + cash(sim.valueOfCompany(game)), 'Locations', open) +
        `<div class="locations">
            ${open ? activeLocationPanel() + potsPanel() : ''}
            ${!open && needsCity ? `<section class="content-panel">${ukPanel()}</section>` : ''}
            <div class="item-grid">
                <section class="content-panel">${open ? ukPanel() : expansionProgress('UK branches', sim.ukTarget)}</section>
                <section class="content-panel">${overseasPanel()}</section>
            </div>
            ${continentPanel()}
        </div>`;
}

function moveMoney() {
    if (!game || location.hash !== '#locations') return;
    const amount = Number(value('transferAmount'));
    const direction = value('transferDirection');
    const branch = direction.startsWith('branch:') ? direction.slice(7) : null;
    const source = direction === 'withdraw' ? game.sharedMoney : sim.transferableCash(game);
    if (!sim.transfer(game, branch ? 'branch' : direction, amount, branch)) {
        byId('transferError').textContent = amount > source && amount > 0 ?
            'The source pot has ' + cash(Math.max(0, source)) + ' available to transfer. Restricted opening money stays at its branch.' : 'Enter a positive amount in pounds and pence.';
        return;
    }
    const target = byId('swapTarget')?.value;
    const to = branch || (direction === 'deposit' ? 'the shared pot' : 'the ' + game.activeLocation + ' pot');
    finish('locations', cash(amount) + ' moved to ' + to + '.');
    if (target) byId('swapTarget').value = target;
}

async function locationAction(el) {
    const action = el.dataset.action;
    if (action === 'swap-location') {
        const target = value('swapTarget');
        const targetPack = sim.regionalCities.find(city => city.name === target)?.packId;
        if (targetPack && !await requireExpansionAccess(targetPack, true)) return;
        if (!sim.swapLocation(game, target)) return;
        const tip = game.sharedMoney > 0 ? ' Move money from the shared pot to get started.' :
            ' To fund this location, send available cash directly from another location.';
        finish('locations', 'Now managing ' + target + '.' + (game.money === 0 && !game.bankrupt ? tip : ''));
        return;
    }
    const country = action === 'enter-country';
    const expansion = action === 'enter-expansion-city' || action === 'enter-europe-city';
    const packId = action === 'enter-europe-city' ? 'europe' : el.dataset.pack;
    const naming = action === 'name-location';
    const index = Number(el.dataset.id);
    const market = country && sim.strategyAPI.countries[index];
    const city = expansion && cityForRegion(sim.expansionRegion(packId), el.dataset.id);
    if (expansion && (!city || !await requireExpansionAccess(packId, true))) return;
    if (country && !market) return;
    const name = country ? market.name : expansion ? city.name : value('branchCity');
    if (!country && !expansion && (!sim.ukCities.includes(name) || game.cities.includes(name))) {
        return formError('Choose an available UK city.');
    }
    if (naming) {
        ask('Set ' + name + ' as your ' + (game.cities.length ? 'branch' : 'headquarters') + '?',
            'This location is permanent. There is no charge.', 'Set location', () => {
                if (sim.nameLocation(game, name)) finish('locations', 'Location set to ' + name + '.');
            });
        return;
    }
    const expansionMarket = city && { currency: city.currency, localCost: city.entryFee };
    const cost = country ? sim.strategyAPI.marketQuote(game, market).cost : expansion ?
        sim.strategyAPI.marketQuote(game, expansionMarket).cost : sim.expansionCost(game);
    const targetCompany = game;
    const targetSite = game.activeLocation;
    const open = async () => {
        if (expansion && !await requireExpansionAccess(packId, true)) return;
        if (game !== targetCompany || game.activeLocation !== targetSite || location.hash !== '#locations') return;
        const currentCost = country ? sim.strategyAPI.marketQuote(game, market).cost : expansion ?
            sim.strategyAPI.marketQuote(game, expansionMarket).cost : sim.expansionCost(game);
        if (currentCost !== cost) return finish('locations', 'The branch price has changed. Review the current offer.');
        const opened = country ? sim.strategyAPI.enterCountry(game, index) :
            expansion ? sim.strategyAPI.enterExpansionCity(game, packId, city.id, ExpansionAccess.has(packId)) : sim.expand(game, name);
        if (!opened) return message('notice', 'Check your company value, local pot and available locations.', 'error');
        finish('locations', name + ' is open. Press Swap location to manage it.');
        if (byId('swapTarget')) byId('swapTarget').value = name;
    };
    ask(country ? 'Enter ' + name + '?' : 'Open a branch in ' + name + '?',
        'Pay ' + cash(cost) + ' from ' + game.activeLocation + ' and leave ' + cash(game.money - cost) +
        ' in its pot. ' + name + ' receives £50,000 of restricted local operating funds and starts with no staff or stock.',
        country ? 'Enter market' : 'Open branch', () => void open());
}


