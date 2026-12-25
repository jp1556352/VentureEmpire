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
        sim.europeCities.find(c => c.name === name);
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

function europePreview(cityId) {
    const city = sim.europeCities.find(item => item.id === cityId);
    if (!city) return '';
    const quote = sim.strategyAPI.marketQuote(game, { currency: city.currency, localCost: city.entryFee });
    const local = new Intl.NumberFormat('en-GB', { style: 'currency', currency: city.currency });
    return `<p class="muted">${local.format(city.entryFee)} entry · ${localQuote(city)}<br>
        Operating costs ×${city.operatingCost.toFixed(2)} · Wages ×${city.wages.toFixed(2)} ·
        Local tax ×${city.tax.toFixed(2)} · Market growth ×${city.growth.toFixed(2)}.</p>
        <button class="secondary-button" data-action="enter-europe-city" data-id="${city.id}"
            ${!sim.overseasUnlocked(game) || !ExpansionAccess.has('europe') || quote.cost > sim.transferableCash(game) || game.bankrupt ? 'disabled' : ''}>
            Enter market · ${cash(quote.cost)}</button>
        ${quote.cost > sim.transferableCash(game) ? `<p class="muted">You need another ${cash(quote.cost - sim.transferableCash(game))} in unrestricted local funds.</p>` : ''}`;
}

function europePanel() {
    const access = ExpansionAccess.snapshot();
    if (!access.checked && !access.loading) {
        void ExpansionAccess.check().then(() => {
            if (location.hash === '#locations') navigate('locations');
        });
    }
    const unlocked = sim.overseasUnlocked(game);
    const available = sim.europeCities.filter(city => !game.strategy.europeCities.includes(city.id));
    const opened = sim.europeCities.filter(city => game.strategy.europeCities.includes(city.id));
    const status = access.test.includes('europe') ? 'Development test access · temporary' :
        access.owned.includes('europe') ? 'Owned · permanent access' :
        !access.checked && !access.error ? 'Checking account access…' :
        access.error || (access.loading ? 'Checking account access…' : 'Sign in to verify Europe access.');
    return `<section class="content-panel europe-panel">
        <div class="item-card-heading"><div><p class="eyebrow">EUROPE EXPANSION · £1.99 ONCE</p><h2>European markets</h2></div>
            <span class="lock-label">${ExpansionAccess.has('europe') ? 'Unlocked' : 'Locked'}</span></div>
        <p class="muted">${esc(status)} ${!ExpansionAccess.has('europe') ? 'Purchases are not available yet.' : ''}</p>
        ${!unlocked ? `<p class="muted">Also requires ${sim.formatTarget(sim.overseasTarget)} company value. ${cash(Math.max(0, sim.overseasTarget - sim.valueOfCompany(game)))} to go.</p>` : ''}
        ${opened.length ? `<h3>Open Europe locations</h3><div class="europe-city-grid">${opened.map(city =>
            `<span class="europe-city open">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</span>`).join('')}</div>` : ''}
        ${available.length ? `<label for="europeCity">New European market</label>
            <select id="europeCity"><option value="">Choose a city</option>${available.map(city =>
                `<option value="${city.id}">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</option>`).join('')}</select>
            <div id="europePreview">${europePreview(available[0]?.id)}</div>` : '<p class="muted">You operate in every Europe market in this pack.</p>'}
        <div class="europe-city-grid">${sim.europeCities.map(city => {
            const isOpen = game.strategy.europeCities.includes(city.id);
            return `<div class="europe-city ${isOpen ? 'open' : 'locked'}">
                <strong>${esc(city.name)}</strong><span>${esc(city.country)} · ${esc(city.currency)}</span>
                <span>${isOpen ? 'Open' : !ExpansionAccess.has('europe') ? 'Pack locked' : !unlocked ? 'Requires £1m' : 'Available'}</span>
            </div>`;
        }).join('')}</div>
    </section>`;
}

function regionalPreview(packId, cityId) {
    const city = sim.southAmericaCities.find(item => item.id === cityId);
    if (!city) return '';
    const quote = sim.strategyAPI.marketQuote(game, { currency: city.currency, localCost: city.entryFee });
    const local = new Intl.NumberFormat('en-GB', { style: 'currency', currency: city.currency });
    return `<p class="muted">${local.format(city.entryFee)} entry · ${localQuote(city)}<br>
        Operating costs ×${city.operatingCost.toFixed(2)} · Wages ×${city.wages.toFixed(2)} ·
        Local tax ×${city.tax.toFixed(2)} · Market growth ×${city.growth.toFixed(2)}.</p>
        <button class="secondary-button" data-action="enter-south-america-city" data-id="${city.id}"
            ${!sim.overseasUnlocked(game) || !ExpansionAccess.has(packId) || quote.cost > sim.transferableCash(game) || game.bankrupt ? 'disabled' : ''}>
            Enter market · ${cash(quote.cost)}</button>
        ${quote.cost > sim.transferableCash(game) ? `<p class="muted">You need another ${cash(quote.cost - sim.transferableCash(game))} in unrestricted local funds.</p>` : ''}`;
}

function southAmericaPanel() {
    const packId = 'south-america';
    const access = ExpansionAccess.snapshot();
    if (!access.checked && !access.loading) {
        void ExpansionAccess.check().then(() => {
            if (location.hash === '#locations') navigate('locations');
        });
    }
    const unlocked = sim.overseasUnlocked(game);
    const available = sim.southAmericaCities.filter(city => !game.strategy.southAmericaCities.includes(city.id));
    const opened = sim.southAmericaCities.filter(city => game.strategy.southAmericaCities.includes(city.id));
    const status = access.test.includes(packId) ? 'Development test access · temporary' :
        access.owned.includes(packId) ? 'Owned · permanent access' :
        !access.checked && !access.error ? 'Checking account access…' :
        access.error || (access.loading ? 'Checking account access…' : 'Sign in to verify South America access.');
    return `<section class="content-panel south-america-panel">
        <div class="item-card-heading"><div><p class="eyebrow">SOUTH AMERICA EXPANSION · £1.99 ONCE</p><h2>South American markets</h2></div>
            <span class="lock-label">${ExpansionAccess.has(packId) ? 'Unlocked' : 'Locked'}</span></div>
        <p class="muted">${esc(status)} ${!ExpansionAccess.has(packId) ? 'Purchases are not available yet.' : ''}</p>
        ${!unlocked ? `<p class="muted">Also requires ${sim.formatTarget(sim.overseasTarget)} company value. ${cash(Math.max(0, sim.overseasTarget - sim.valueOfCompany(game)))} to go.</p>` : ''}
        ${opened.length ? `<h3>Open South America locations</h3><div class="europe-city-grid">${opened.map(city =>
            `<span class="europe-city open">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</span>`).join('')}</div>` : ''}
        ${available.length ? `<label for="southAmericaCity">New South American market</label>
            <select id="southAmericaCity"><option value="">Choose a city</option>${available.map(city =>
                `<option value="${city.id}">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</option>`).join('')}</select>
            <div id="southAmericaPreview">${regionalPreview(packId, available[0]?.id)}</div>` : '<p class="muted">You operate in every South America market in this pack.</p>'}
        <div class="europe-city-grid">${sim.southAmericaCities.map(city => {
            const isOpen = game.strategy.southAmericaCities.includes(city.id);
            return `<div class="europe-city ${isOpen ? 'open' : 'locked'}">
                <strong>${esc(city.name)}</strong><span>${esc(city.country)} · ${esc(city.currency)}</span>
                <span>${isOpen ? 'Open' : !ExpansionAccess.has(packId) ? 'Pack locked' : !unlocked ? 'Requires £1m' : 'Available'}</span>
            </div>`;
        }).join('')}</div>
    </section>`;
}

function africaPanel() {
    const packId = 'africa';
    const access = ExpansionAccess.snapshot();
    if (!access.checked && !access.loading) void ExpansionAccess.check();
    const available = sim.africaCities.filter(city => !game.strategy.africaCities.includes(city.id));
    const opened = sim.africaCities.filter(city => game.strategy.africaCities.includes(city.id));
    const status = access.test.includes(packId) ? 'Development test access · temporary' :
        access.owned.includes(packId) ? 'Owned · permanent access' : 'Sign in to verify Africa access.';
    const preview = city => {
        if (!city) return '';
        const quote = sim.strategyAPI.marketQuote(game, city);
        const local = new Intl.NumberFormat('en-GB', { style: 'currency', currency: city.currency });
        return `<p class="muted">${local.format(city.entryFee)} entry · 1 ${city.currency} = £${quote.rate.toFixed(sim.strategyAPI.currencies[city.currency].digits)}<br>
            Operating ×${city.operatingCost.toFixed(2)} · Wages ×${city.wages.toFixed(2)} · Tax ×${city.tax.toFixed(2)} · Growth ×${city.growth.toFixed(2)}.</p>
            <button class="secondary-button" data-action="enter-africa-city" data-id="${city.id}"
                ${!sim.overseasUnlocked(game) || !ExpansionAccess.has(packId) || quote.cost > sim.transferableCash(game) || game.bankrupt ? 'disabled' : ''}>Enter market · ${cash(quote.cost)}</button>`;
    };
    return `<section class="content-panel africa-panel">
        <div class="item-card-heading"><div><p class="eyebrow">AFRICA EXPANSION · £1.99 ONCE</p><h2>African markets</h2></div>
            <span class="lock-label">${ExpansionAccess.has(packId) ? 'Unlocked' : 'Locked'}</span></div>
        <p class="muted">${esc(status)} ${!ExpansionAccess.has(packId) ? 'Purchases are not available yet.' : ''}</p>
        ${opened.length ? `<h3>Open Africa locations</h3><div class="europe-city-grid">${opened.map(city => `<span class="europe-city open">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</span>`).join('')}</div>` : ''}
        ${available.length ? `<label for="africaCity">New African market</label>
            <select id="africaCity"><option value="">Choose a city</option>${available.map(city => `<option value="${city.id}">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</option>`).join('')}</select>
            <div id="africaPreview">${preview(available[0])}</div>` : '<p class="muted">You operate in every Africa market in this pack.</p>'}
        <div class="europe-city-grid">${sim.africaCities.map(city => `<div class="europe-city ${game.strategy.africaCities.includes(city.id) ? 'open' : 'locked'}"><strong>${esc(city.name)}</strong><span>${esc(city.country)} · ${esc(city.currency)}</span><span>${game.strategy.africaCities.includes(city.id) ? 'Open' : ExpansionAccess.has(packId) ? 'Available' : 'Pack locked'}</span></div>`).join('')}</div>
    </section>`;
}

function antarcticaPanel() {
    const available=sim.antarcticaCities.filter(city=>!game.strategy.antarcticaCities.includes(city.id));
    const opened=sim.antarcticaCities.filter(city=>game.strategy.antarcticaCities.includes(city.id));
    const a=game.strategy.antarctica;
    return `<section class="content-panel antarctica-panel">
        <div class="item-card-heading"><div><p class="eyebrow">ANTARCTICA EXPANSION · £2.99 ONCE</p><h2>Polar operations</h2></div>
            <span class="lock-label">${ExpansionAccess.has('antarctica')?'Unlocked':'Locked'}</span></div>
        <p class="muted">${esc(a.season)} season · ${a.contracts.length} contracts · ${a.compliance}% compliance · ${a.infrastructure.length} infrastructure sites</p>
        ${opened.length?`<h3>Operational areas</h3><div class="europe-city-grid">${opened.map(city=>`<span class="europe-city open">${esc(city.name)} · ${esc(city.currency)}</span>`).join('')}</div>`:''}
        ${available.length?`<label for="antarcticaCity">New support operation</label><select id="antarcticaCity">${available.map(city=>`<option value="${city.id}">${esc(city.name)} · ${esc(city.currency)}</option>`).join('')}</select>
        <button class="secondary-button" data-action="enter-antarctica-city" ${ExpansionAccess.has('antarctica')&&sim.overseasUnlocked(game)?'':'disabled'}>Enter polar operation</button>`:'<p class="muted">All Antarctica operational areas are open.</p>'}
        <button class="secondary-button" data-action="antarctica-contract" ${ExpansionAccess.has('antarctica')?'':'disabled'}>Accept fictional research contract</button>
    </section>`;
}

function factoryView(factory, index) {
    const running = factory.condition > 0 && factory.efficiency > 0;
    const shapes = {
        Press: '<path d="M-28 0V-60H28V0H19V-48H-19V0Z"/><rect x="-15" y="-45" width="30" height="14"/>',
        Assembly: '<path d="M-23 0V-12L-14-45L12-33L21-15" fill="none" stroke="#72e6bd" stroke-width="10"/><circle cx="-14" cy="-45" r="8"/>',
        Packing: '<path d="M-31 0V-44H31V0H19V-32H-19V0Z"/><rect x="-7" y="-33" width="14" height="15"/>'
    };
    return `<article><h3>${esc(factory.name)} · ${esc(factory.type)}</h3>
    <p>Capacity ${factory.capacity} · Efficiency ${factory.efficiency}% · Condition ${factory.condition}%</p>
    <svg viewBox="0 0 360 145" role="img" aria-label="Factory line simulation" style="width:100%;max-width:720px;background:#102934;border-radius:12px">
      <path d="M0 91H360" stroke="#607b89" stroke-width="17"/>
      ${Array.from({length:18},(_,i)=>`<circle cx="${10+i*20}" cy="91" r="6" fill="#182f39"/>`).join('')}
      ${factory.layout.map((name,i)=>`<g transform="translate(${60+i*120} 82)" fill="#72e6bd">${shapes[name]}
        <text y="46" text-anchor="middle" fill="white" font-size="13">${name}</text></g>`).join('')}
      ${[0,120,240].map(x=>`<g transform="translate(${x} 0)"><path fill="#ffbd69" d="M0 82V65H22V82Z"/><path stroke="#975627" d="M11 65V74"/>
        ${running && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? `<animateTransform attributeName="transform" type="translate" from="-24 0" to="360 0" dur="${600/factory.efficiency}s" begin="-${x/60}s" repeatCount="indefinite"/>` : ''}</g>`).join('')}
      <path fill="#d3faff" opacity=".09" d="M80 0H160L75 145H0ZM185 0H200L115 145H100Z"/>
    </svg>
    <details><summary>Edit floor layout</summary><p>Swap neighbouring machines. Layout changes are visual only.</p>
    ${factory.layout.slice(1).map((name,i)=>`<button class="secondary-button" data-action="move-machine" data-factory="${index}" data-slot="${i}">Swap ${factory.layout[i]} and ${name}</button>`).join('')}</details></article>`;
}

function corporateControls(c) {
    return `<h3>Management</h3>
    ${c.subsidiaries.map(s=>`<p>${esc(s.name)} · Target ${cash(s.target)}</p>`).join('')}
    ${Object.entries(c.executives).map(([role,name])=>`<p>${esc(role)} · ${esc(name)}</p>`).join('')}
    <select aria-label="Executive role" id="execRole">${['CEO','CFO','COO','CMO','CTO','CHRO','Procurement chief'].map(r=>`<option>${r}</option>`).join('')}</select>
    <input id="execName" aria-label="Executive name" maxlength="60" placeholder="Executive name">
    <button class="secondary-button" data-action="appoint">Appoint executive</button>
    <h3>Planned budgets</h3><p>Planning only. No cash is deducted.</p>
    ${Object.entries(c.departments).map(([dept,value])=>`<p>${esc(dept)} · ${cash(value)}</p>`).join('')}
    <select id="deptName" aria-label="Department">${['Finance','Marketing','HR','Procurement','R&D','Manufacturing','Logistics','Legal','Technology','Strategy'].map(d=>`<option>${esc(d)}</option>`).join('')}</select>
    <input id="deptAmount" aria-label="Budget in pounds" type="number" min="1" max="100000000" placeholder="Budget (£)">
    <button class="secondary-button" data-action="budget">Save budget</button>`;
}

function gameplayExpansionPanels() {
    return `<section class="content-panel industrial-panel">
        <p class="eyebrow">INDUSTRIAL REVOLUTION · £7.00 MINIMUM</p><h2>Manufacturing operations</h2>
        <p class="muted">${game.strategy.industrial.factories.length ? `${game.strategy.industrial.factories.length} factories · ${game.strategy.industrial.research.length} manufacturing techniques` : 'No factories built. Add workshops, automated lines and raw material inventories.'}</p>
        <button class="secondary-button" data-action="build-factory" ${ExpansionAccess.has('industrial-revolution')?'':'disabled'}>Build workshop · £25,000</button>
        ${ExpansionAccess.has('industrial-revolution') ? game.strategy.industrial.factories.map(factoryView).join('') : ''}
    </section>
    <section class="content-panel financial-panel">
        <p class="eyebrow">FINANCIAL DISTRICT · £1.99 ONCE</p><h2>Fictional finance</h2>
        <p class="muted">${cash(game.strategy.financial.cashReserves)} in reserves · ${game.strategy.financial.bonds.length} bonds · ${game.strategy.financial.deposits.length} deposits</p>
        <button class="secondary-button" data-action="financial-bond" ${ExpansionAccess.has('financial-district')?'':'disabled'}>Buy fictional £1,000 corporate bond</button>
        <button class="secondary-button" data-action="financial-deposit" ${ExpansionAccess.has('financial-district')?'':'disabled'}>Create £500 fictional deposit</button>
        <p>52 weeks · Bonds earn 6%, deposits earn 4%. Payout goes to the active location.</p>
        ${[...game.strategy.financial.deposits,...game.strategy.financial.bonds].map(item=>`<p>${esc(item.name)} · ${cash(item.value + item.interest)} due in ${item.weeks} weeks</p>`).join('')}
    </section>
    <section class="content-panel corporate-panel">
        <p class="eyebrow">CORPORATE EMPIRE · £5.00 MINIMUM</p><h2>Corporate group</h2>
        <p class="muted">${game.strategy.corporate.subsidiaries.length} subsidiaries · ${game.strategy.corporate.grantClaimed?'£100,000 grant claimed':'One-time grant available'}</p>
        <button class="secondary-button" data-action="claim-corporate-grant" ${ExpansionAccess.has('corporate-empire')&&!game.strategy.corporate.grantClaimed?'':'disabled'}>Claim £100,000 grant</button>
        <button class="secondary-button" data-action="create-subsidiary" ${ExpansionAccess.has('corporate-empire')?'':'disabled'}>Create regional subsidiary</button>
        ${ExpansionAccess.has('corporate-empire') ? corporateControls(game.strategy.corporate) : ''}
    </section>`;
}

function careersPanel() {
    const c=game.strategy.career;
    const groups=[...new Set(sim.careers.map(item=>item.group))];
    return `<section class="content-panel careers-panel">
        <div class="item-card-heading"><div><p class="eyebrow">CAREERS EXPANSION · £5.00 ONCE</p><h2>Career Mode</h2></div>
            <span class="lock-label">${ExpansionAccess.has('careers')?'Unlocked':'Locked'}</span></div>
        <p class="muted">${esc(c.employer?c.employer:'Begin as an employee, build qualifications and eventually start a company.')}</p>
        ${c.employer?`<div class="balances"><div><p class="eyebrow">Level</p><strong>${sim.strategyAPI.careerLevels[c.level]}</strong></div><div><p class="eyebrow">Savings</p><strong>${cash(c.savings)}</strong></div><div><p class="eyebrow">Salary</p><strong>${cash(c.salary)} / year</strong></div></div>
        <p>${c.experience} XP · ${esc(c.skills.join(', ') || 'No qualifications yet')}</p>
        ${['Leadership','Communication','Finance','Marketing','Negotiation','Product development','Procurement','Strategy','Operations'].filter(skill=>!c.skills.includes(skill)).map(skill=>`<button class="secondary-button" data-action="train-career" data-skill="${skill}" ${c.savings<500||!ExpansionAccess.has('careers')?'disabled':''}>${skill} · £500</button>`).join('')}`:
        `<label for="careerType">Business type</label><select id="careerType">${groups.map(group=>`<optgroup label="${esc(group)}">${sim.careers.filter(job=>job.group===group).map(job=>`<option value="${job.id}">${esc(job.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        <button class="secondary-button" data-action="start-career" ${!ExpansionAccess.has('careers')?'disabled':''}>Start career</button>`}
    </section>`;
}

function oceaniaPanel() {
    const packId='oceania';
    const access=ExpansionAccess.snapshot();
    if(!access.checked&&!access.loading) void ExpansionAccess.check();
    const available=sim.oceaniaCities.filter(city=>!game.strategy.oceaniaCities.includes(city.id));
    const opened=sim.oceaniaCities.filter(city=>game.strategy.oceaniaCities.includes(city.id));
    const status=access.test.includes(packId)?'Development test access · temporary':access.owned.includes(packId)?'Owned · permanent access':'Sign in to verify Oceania access.';
    return `<section class="content-panel oceania-panel">
        <div class="item-card-heading"><div><p class="eyebrow">OCEANIA EXPANSION · £1.99 ONCE</p><h2>Oceania markets</h2></div>
            <span class="lock-label">${ExpansionAccess.has(packId)?'Unlocked':'Locked'}</span></div>
        <p class="muted">${esc(status)} ${!ExpansionAccess.has(packId)?'Purchases are not available yet.':''}</p>
        ${opened.length?`<h3>Open Oceania locations</h3><div class="europe-city-grid">${opened.map(city=>`<span class="europe-city open">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</span>`).join('')}</div>`:''}
        ${available.length?`<label for="oceaniaCity">New Oceania market</label>
            <select id="oceaniaCity"><option value="">Choose a city</option>${available.map(city=>`<option value="${city.id}">${esc(city.name)} · ${esc(city.country)} · ${esc(city.currency)}</option>`).join('')}</select>
            <div id="oceaniaPreview"></div>`:'<p class="muted">You operate in every Oceania market in this pack.</p>'}
        <div class="europe-city-grid">${sim.oceaniaCities.map(city=>`<div class="europe-city ${game.strategy.oceaniaCities.includes(city.id)?'open':'locked'}"><strong>${esc(city.name)}</strong><span>${esc(city.country)} · ${esc(city.currency)}</span><span>${game.strategy.oceaniaCities.includes(city.id)?'Open':ExpansionAccess.has(packId)?'Available':'Pack locked'}</span></div>`).join('')}</div>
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
            ${europePanel()}
            ${southAmericaPanel()}
            ${africaPanel()}
            ${oceaniaPanel()}
            ${careersPanel()}
            ${antarcticaPanel()}
            ${gameplayExpansionPanels()}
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
    const api = sim.strategyAPI;
    if (action === 'move-machine') {
        if (!ExpansionAccess.has('industrial-revolution')) return;
        const line = game.strategy.industrial.factories[Number(el.dataset.factory)]?.layout;
        const i = Number(el.dataset.slot);
        if (!line || ![0,1].includes(i)) return;
        [line[i],line[i+1]] = [line[i+1],line[i]];
        return finish('locations','Machine positions saved.');
    }
    if (action === 'appoint' || action === 'budget') {
        if (!ExpansionAccess.has('corporate-empire')) return;
        const ok = action === 'appoint'
            ? api.assignExecutive(game,byId('execRole').value,byId('execName').value)
            : api.setDepartmentBudget(game,byId('deptName').value,Number(byId('deptAmount').value));
        return finish('locations',ok ? 'Management plan saved.' : 'Enter a name or a positive budget up to £100 million.');
    }
    if (action === 'train-career') {
        if (ExpansionAccess.has('careers') && api.trainCareerSkill(game, el.dataset.skill))
            finish('locations','Qualification earned · +100 XP');
        return;
    }
    if(action==='start-career'){
        if(!ExpansionAccess.has('careers')) return;
        const job = sim.careers.find(item=>item.id===byId('careerType').value);
        if(job && api.startCareer(game) && api.applyCareerJob(game, job.group, 26000, job.name)) finish('locations','Career started. Weekly reviews can now build experience.');
        return;
    }
    if(action==='build-factory'){
        if(ExpansionAccess.has('industrial-revolution')&&sim.strategyAPI.buildFactory(game,'Factory '+(game.strategy.industrial.factories.length+1),'Workshop')) finish('locations','Workshop factory built.');
        return;
    }
    if(action==='financial-bond'){
        if(ExpansionAccess.has('financial-district')&&sim.strategyAPI.buyCorporateBond(game,'Fictional Growth Bond',1000)) finish('locations','Fictional corporate bond purchased.');
        return;
    }
    if(action==='financial-deposit'){
        if(ExpansionAccess.has('financial-district')&&sim.strategyAPI.depositFinancialCash(game,500,52)) finish('locations','Fictional 52-week deposit created.');
        return;
    }
    if(action==='claim-corporate-grant'){
        if(ExpansionAccess.has('corporate-empire')&&sim.strategyAPI.claimCorporateGrant(game,true)) finish('locations','Corporate Empire grant claimed once.');
        return;
    }
    if(action==='create-subsidiary'){
        if(ExpansionAccess.has('corporate-empire')&&sim.strategyAPI.createSubsidiary(game,'Regional subsidiary '+(game.strategy.corporate.subsidiaries.length+1),50000)) finish('locations','Regional subsidiary created.');
        return;
    }
    if(action==='enter-antarctica-city'){
        if(!await requireAntarcticaAccess(true)) return;
        const id=value('antarcticaCity');
        if(sim.strategyAPI.enterAntarcticaCity(game,id,ExpansionAccess.has('antarctica'))) finish('locations','Antarctica operation open. Press Swap location to manage it.');
        return;
    }
    if(action==='antarctica-contract'){
        if(ExpansionAccess.has('antarctica')&&sim.strategyAPI.antarcticaContract(game,'Polar research supply contract',25000,100,80,6)) finish('locations','Fictional research contract accepted.');
        return;
    }
    if (action === 'swap-location') {
        const target = value('swapTarget');
        if (sim.europeCities.some(city => city.name === target) && !await requireEuropeAccess(true)) return;
        if (sim.southAmericaCities.some(city => city.name === target) && !await requireSouthAmericaAccess(true)) return;
        if (sim.africaCities.some(city => city.name === target) && !await requireAfricaAccess(true)) return;
        if (sim.oceaniaCities.some(city => city.name === target) && !await requireOceaniaAccess(true)) return;
        if (sim.antarcticaCities.some(city=>city.name===target)&&!await requireAntarcticaAccess(true)) return;
        if (!sim.swapLocation(game, target)) return;
        const tip = game.sharedMoney > 0 ? ' Move money from the shared pot to get started.' :
            ' To fund this location, send available cash directly from another location.';
        finish('locations', 'Now managing ' + target + '.' + (game.money === 0 && !game.bankrupt ? tip : ''));
        return;
    }
    const country = action === 'enter-country';
    const europe = action === 'enter-europe-city';
    const southAmerica = action === 'enter-south-america-city';
    const africa = action === 'enter-africa-city';
    const oceania = action === 'enter-oceania-city';
    const naming = action === 'name-location';
    const index = Number(el.dataset.id);
    const market = country && sim.strategyAPI.countries[index];
    const city = europe && sim.europeCities.find(item => item.id === el.dataset.id);
    const southAmericaCity = southAmerica && sim.southAmericaCities.find(item => item.id === el.dataset.id);
    const africaCity = africa && sim.africaCities.find(item => item.id === el.dataset.id);
    const oceaniaCity = oceania && sim.oceaniaCities.find(item => item.id === el.dataset.id);
    if (europe && (!city || !await requireEuropeAccess(true))) return;
    if (southAmerica && (!southAmericaCity || !await requireSouthAmericaAccess(true))) return;
    if (africa && (!africaCity || !await requireAfricaAccess(true))) return;
    if (oceania && (!oceaniaCity || !await requireOceaniaAccess(true))) return;
    const name = country ? market.name : europe ? city.name : southAmerica ? southAmericaCity.name :
        africa ? africaCity.name : oceania ? oceaniaCity.name : value('branchCity');
    if (!country && !europe && (!sim.ukCities.includes(name) || game.cities.includes(name))) {
        return formError('Choose an available UK city.');
    }
    if (naming) {
        ask('Set ' + name + ' as your ' + (game.cities.length ? 'branch' : 'headquarters') + '?',
            'This location is permanent. There is no charge.', 'Set location', () => {
                if (sim.nameLocation(game, name)) finish('locations', 'Location set to ' + name + '.');
            });
        return;
    }
    const europeMarket = city && { currency: city.currency, localCost: city.entryFee };
    const southAmericaMarket = southAmericaCity && { currency: southAmericaCity.currency, localCost: southAmericaCity.entryFee };
    const africaMarket = africaCity && { currency: africaCity.currency, localCost: africaCity.entryFee };
    const oceaniaMarket = oceaniaCity && { currency: oceaniaCity.currency, localCost: oceaniaCity.entryFee };
    const cost = country ? sim.strategyAPI.marketQuote(game, market).cost : europe ?
        sim.strategyAPI.marketQuote(game, europeMarket).cost : southAmerica ?
        sim.strategyAPI.marketQuote(game, southAmericaMarket).cost : africa ?
        sim.strategyAPI.marketQuote(game, africaMarket).cost : oceania ?
        sim.strategyAPI.marketQuote(game, oceaniaMarket).cost : sim.expansionCost(game);
    const open = async () => {
        if (europe && !await requireEuropeAccess(true)) return;
        if (southAmerica && !await requireSouthAmericaAccess(true)) return;
        if (africa && !await requireAfricaAccess(true)) return;
        if (oceania && !await requireOceaniaAccess(true)) return;
        const currentCost = country ? sim.strategyAPI.marketQuote(game, market).cost : europe ?
            sim.strategyAPI.marketQuote(game, europeMarket).cost : southAmerica ?
            sim.strategyAPI.marketQuote(game, southAmericaMarket).cost : africa ?
            sim.strategyAPI.marketQuote(game, africaMarket).cost : oceania ?
            sim.strategyAPI.marketQuote(game, oceaniaMarket).cost : sim.expansionCost(game);
        if (currentCost !== cost) return finish('locations', 'The branch price has changed. Review the current offer.');
        const opened = country ? sim.strategyAPI.enterCountry(game, index) :
            europe ? sim.strategyAPI.enterEuropeCity(game, city.id, ExpansionAccess.has('europe')) :
            southAmerica ? sim.strategyAPI.enterSouthAmericaCity(game, southAmericaCity.id, ExpansionAccess.has('south-america')) :
            africa ? sim.strategyAPI.enterAfricaCity(game, africaCity.id, ExpansionAccess.has('africa')) :
            oceania ? sim.strategyAPI.enterOceaniaCity(game, oceaniaCity.id, ExpansionAccess.has('oceania')) :
            sim.expand(game, name);
        if (!opened) return message('notice', 'Check your company value, local pot and available locations.', 'error');
        finish('locations', name + ' is open. Press Swap location to manage it.');
        byId('swapTarget').value = name;
    };
    ask(country ? 'Enter ' + name + '?' : 'Open a branch in ' + name + '?',
        'Pay ' + cash(cost) + ' from ' + game.activeLocation + ' and leave ' + cash(game.money - cost) +
        ' in its pot. ' + name + ' receives £50,000 of restricted local operating funds and starts with no staff or stock.',
        country ? 'Enter market' : 'Open branch', () => void open());
}


