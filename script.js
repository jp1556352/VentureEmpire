'use strict';

const sim = Simulation;
const byId = id => document.getElementById(id);
const PRACTICE = new URLSearchParams(location.search).get('practice') === '1';
const STORAGE_KEY = PRACTICE ? 'venturelyPractice' : 'venturelyBusiness';
const main = byId('screen');
const dialog = byId('dialog');
const moneyFormat = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const cash = amount => moneyFormat.format(amount);
const units = amount => amount.toLocaleString('en-GB');
const tone = amount => amount < 0 ? 'negative' : 'positive';
const value = field => byId(field).value.trim();
const industries = Object.keys(sim.sectors);
const categories = ['Electronics', 'Automotive', 'Clothing', 'Food & Drink', 'Software', 'Accessories', 'Services', 'Other'];
const screens = {
    dashboard, business: companyPage, products: productsPage, 'new-product': productForm,
    strategy: strategyPage, achievements: achievementsPage, warehouse: warehousePage, marketing: marketingPage, competition: competitionPage, employees: employeesPage, finances: financesPage
};

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function message(id, text, type = '') {
    const node = byId(id);
    node.hidden = !text;
    node.className = 'notice ' + type;
    node.textContent = text;
}

function formError(text) {
    byId('errorMessage').textContent = text;
}

// Practice has its own per-tab storage. It never opens the player's normal save.
function storage() {
    return PRACTICE ? window.sessionStorage : window.localStorage;
}
let csvURL = null;
let lastRaw = null;
let unreadable = false;
let game = load();

function load() {
    try {
        lastRaw = storage().getItem(STORAGE_KEY);
    } catch {
        message('saveWarning', 'Storage is unavailable. Changes may be lost when you leave this page.', 'error');
        return null;
    }
    if (lastRaw === null) return null;
    try {
        const loaded = sim.migrate(JSON.parse(lastRaw));
        if (loaded) {
            sim.award(loaded);
            return loaded;
        }
    } catch { /* Preserve the damaged save until a reset is confirmed. */ }
    unreadable = true;
    return null;
}

function save(clear = false) {
    try {
        const store = storage();
        if (store.getItem(STORAGE_KEY) !== lastRaw) {
            message('saveWarning', 'Your save changed in another tab. Reload to use that version. Changes here are unsaved.', 'error');
            return false;
        }
        const raw = clear ? null : JSON.stringify(game);
        if (clear) store.removeItem(STORAGE_KEY);
        else store.setItem(STORAGE_KEY, raw);
        lastRaw = raw;
        message('saveWarning', '');
        return true;
    } catch {
        message('saveWarning', clear ? 'Your browser could not remove the save. Your company is still here.'
            : 'Changes are unsaved. Check that your browser allows storage and has free space.', 'error');
        return false;
    }
}

function show(route, notice = '') {
    if (!Object.hasOwn(screens, route)) route = 'dashboard';
    if (dialog.open) dialog.close();
    if (csvURL) {
        URL.revokeObjectURL(csvURL);
        csvURL = null;
    }
    if (!game && route !== 'dashboard') {
        if (route !== 'business') notice = 'Create a company first to unlock this section.';
        route = 'business';
    }
    const current = route === 'new-product' ? 'products' : route;
    for (const link of document.querySelectorAll('nav a')) {
        const active = link.dataset.page === current;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    }
    message('notice', notice);
    if (unreadable) {
        main.innerHTML = `<section class="content-panel danger-panel"><h1>Save could not be read</h1>
            <p class="muted">Your saved data is still in this browser. Try reloading before resetting it.</p>
            <button class="danger-button" data-action="reset">Reset saved game</button></section>`;
        return;
    }
    const alert = game && !game.bankrupt && game.event !== 'normal' ? marketAlert() : '';
    main.innerHTML = (game ? cashWarning() : '') + alert + screens[route]();
    if (game?.bankrupt) {
        for (const control of main.querySelectorAll('input:not(#trendWeek), textarea, select:not(#trendRange), button:not([data-action="reset"],[data-action="metric"],[data-action="more"])')) {
            control.disabled = true;
        }
    }
    if (game && route === 'warehouse' && game.products.length) batchGuide();
    if (game && route === 'new-product') priceGuide();
    if (game && route === 'marketing') boostGuide();
    if (game && route === 'employees') roleGuide();
    document.title = main.querySelector('h1').textContent + ' | Venturely';
    window.scrollTo(0, 0);
    main.querySelector('h1').focus({ preventScroll: true });
}

function navigate(route, notice) {
    if (location.hash !== '#' + route) history.pushState(null, '', '#' + route);
    show(route, notice);
}

function finish(route, notice) {
    const unlocked = sim.award(game);
    if (unlocked.length) notice = [notice, 'Unlocked · ' + unlocked.join(', ')].filter(Boolean).join(' ');
    save();
    navigate(route, notice);
}

function header(label, title, allowAdvance = true) {
    const controls = game ? `<div class="header-actions">
        <span class="week-pill">WEEK ${units(game.week)}</span>
        ${allowAdvance && !game.bankrupt ? '<button class="small-button" data-action="advance">Advance week ↗</button>' : ''}
    </div>` : '';
    return `<header class="topbar"><div><p class="eyebrow">${label}</p>
        <h1 tabindex="-1">${title}</h1></div>${controls}</header>`;
}

function stat(label, number, caption, colour = '') {
    return `<div class="stat-card"><span>${label}</span>
        <h3 class="${colour}">${number}</h3><small>${caption}</small></div>`;
}

function stats() {
    return `<section class="stats">
        ${stat('AVAILABLE CAPITAL', cash(game.money), 'Cash available', game.money < 0 ? 'negative' : '')}
        ${stat('COMPANY VALUE', cash(sim.valueOfCompany(game)), 'Estimated business value')}
        ${stat('LIFETIME REVENUE', cash(game.finances.revenue), 'Income from sales')}
        ${stat('REPUTATION', game.reputation.toFixed(2) + ' / 100', 'Earned through sales')}
    </section>`;
}

function detail(label, content, colour = '') {
    return `<div><span>${label}</span><strong class="${colour}">${content}</strong></div>`;
}

function transactionRow(t) {
    return `<div class="transaction-row"><div><strong>${esc(t.description)}</strong><small>${esc(t.date)}</small></div>
        <strong class="${tone(t.amount)}">${t.amount >= 0 ? '+' : ''}${cash(t.amount)}</strong></div>`;
}

function empty(title, hint) {
    return `<div class="empty-state"><h3>${title}</h3><p>${hint}</p></div>`;
}

function options(items) {
    return items.map(s => `<option>${esc(s)}</option>`).join('');
}

function landing() {
    return header('BUSINESS MANAGEMENT', 'Dashboard') + `
        <section class="welcome"><div>
            <p class="eyebrow">YOUR NEXT BIG IDEA STARTS HERE</p>
            <h2>Build something<br><span>worth building.</span></h2>
            <p>Start with £50,000. Launch a product, set your price and compete with three rival businesses.</p>
            <button data-action="create">Create your business ↗</button>
        </div>
        <div class="welcome-graphic" aria-hidden="true"><div class="graphic-circle"></div>
            <div class="graphic-card"><span>YOUR FUTURE COMPANY</span><strong>01</strong><small>START SOMETHING NEW</small></div>
        </div></section>
        <section class="lower-section"><div class="section-heading"><p class="eyebrow">GET STARTED</p><h2>How to play</h2></div>
            <div class="journey-grid">
                <div class="journey-card"><span class="number">01</span><h3>Choose your industry</h3><p>Name your company and decide what you want to sell.</p></div>
                <div class="journey-card"><span class="number">02</span><h3>Develop a product</h3><p>Pay for development once. Set a selling price that covers your production costs.</p></div>
                <div class="journey-card"><span class="number">03</span><h3>Advance the week</h3><p>Pick a weekly plan. Check your graphs, reinvest profits and compete for first place.</p></div>
            </div>
        </section>`;
}

function weeklyResults() {
    const w = game.lastWeek;
    const active = game.products.filter(p => p.active).length;
    if (!w) {
        return `<section class="content-panel"><p class="eyebrow">FIRST STEPS</p><h2>${active ? 'Ready to trade' : 'Ready to launch?'}</h2>
            <p class="muted">${active ? 'Choose Advance week and pick a trading plan to see your first results.'
                : 'Put a product on sale before advancing the week. Wages are paid even if you sell nothing.'}</p></section>`;
    }
    const result = sim.round(w.revenue - w.production - w.wages);
    const feedback = !w.sold ? (active ? 'No sales last week. Compare your prices with the guide on Products.'
        : 'You have no active products. Launch or resume a product to start selling.')
        : w.reputationChange ? 'Your reputation grew by ' + w.reputationChange.toFixed(2) + ' points.'
            : 'Your reputation is at its maximum.';
    return `<section class="content-panel results">
        <p class="eyebrow">WEEK ${units(w.week)} RESULTS</p>
        <h2>${units(w.sold)} ${w.sold === 1 ? 'unit' : 'units'} sold</h2>
        <div class="detail-grid compact-grid">
            ${detail('Revenue', cash(w.revenue))}${detail('Production', cash(w.production))}
            ${detail('Wages', cash(w.wages))}${detail('Trading result', cash(result), tone(result))}
        </div>
        ${w.principal ? `<p class="muted">Loan payment · ${cash(w.principal)} principal and ${cash(w.interest)} interest.</p>` : ''}
        ${w.news.map(item => `<p class="week-news">${esc(item)}</p>`).join('')}
        ${w.missed ? `<p class="negative">${units(w.missed)} orders lost because stock ran out. <a href="#warehouse">Restock</a></p>` : ''}
        <p class="muted">${w.missed ? '' : feedback} See Finances for one-off spending and total profit.</p>
    </section>`;
}

function dashboard() {
    if (!game) return landing();
    const rankings = sim.rankings(game);
    const position = rankings.findIndex(r => r.player) + 1;
    const campaigns = game.campaigns.filter(c => c.weeksRemaining > 0).length;
    return header('BUSINESS MANAGEMENT', 'Dashboard') + `
        <section class="welcome company-welcome"><div>
            <p class="eyebrow">${esc(game.industry)} · ${game.cities.length ? esc(game.cities[0]) + ' HQ · ' : ''}${units(game.expansions + 1)} UK ${game.expansions ? 'LOCATIONS' : 'LOCATION'}</p>
            <h2>${esc(game.name)}</h2><p>${esc(game.description)}</p>
            <div class="button-row"><button data-action="new-product">Develop a product ↗</button>
                <button class="secondary-button" data-action="competition">View competition</button></div>
        </div><div class="welcome-graphic" aria-hidden="true"><div class="graphic-circle"></div>
            <div class="graphic-card"><span>MARKET POSITION</span><strong>#${position}</strong><small>OF ${rankings.length} COMPANIES</small></div>
        </div></section>
        ${stats()}
        <div class="performance-grid">${Trends.panel(game)}${weeklyResults()}</div>
        <section class="content-panel"><p class="eyebrow">BUSINESS OVERVIEW</p><h2>Your company</h2>
            <div class="detail-grid compact-grid">
                ${detail('Market rank', '#' + position + ' of ' + rankings.length)}
                ${detail('Units sold', units(rankings[position - 1].unitsSold))}
                ${detail('Products', units(game.products.length))}
                ${detail('Active campaigns', units(campaigns))}
            </div>
        </section>
        <section class="content-panel"><div class="section-heading"><h2>Latest activity</h2></div>
            <div class="transaction-list">${game.finances.transactions.slice(0, 5).map(transactionRow).join('')}</div>
        </section>`;
}

function setup() {
    return header('NEW VENTURE', 'Create your business') + `
        <form class="setup-panel" id="create" novalidate>
            <p class="eyebrow">STEP 01 / COMPANY DETAILS</p><h2>Let's build your company.</h2>
            <p class="setup-description">Choose your headquarters and industry. You start with ${cash(sim.STARTING_CAPITAL)}.</p>
            <div class="form-grid city-grid">
                <div><label for="companyName">Company name</label><input id="companyName" maxlength="40" placeholder="e.g. Nova Technologies" required></div>
                <div><label for="city">Location</label>
                    <select id="city" required><option value="">Choose a UK city</option>${options(sim.ukCities)}</select></div>
            </div>
            <label for="industry">Choose your industry</label>
            <select id="industry" required><option value="">Select an industry</option>${options(industries)}</select>
            <p id="industryGuide" class="muted preview" aria-live="polite"></p>
            <label for="description">What will your company do?</label>
            <textarea id="description" maxlength="240" placeholder="Describe your business idea..." required></textarea>
            <button>Continue ↗</button><p id="errorMessage" role="alert"></p>
        </form>`;
}

function expansionProgress(title, target) {
    const current = sim.valueOfCompany(game);
    return `<p class="muted">${title} unlocks at ${sim.formatTarget(target)} company value. ${cash(target - current)} to go.</p>
        <progress aria-label="${title}" value="${current}" max="${target}"></progress>`;
}

function locationPanel() {
    const remaining = sim.ukCities.filter(city => !game.cities.includes(city));
    const naming = game.cities.length < game.expansions + 1;
    const cost = sim.expansionCost(game);
    const label = !game.cities.length ? 'Headquarters' : naming ? 'Existing branch' : 'New branch';
    let controls = '';
    if (!remaining.length) {
        controls = '<p class="muted">You operate in every available UK city.</p>';
    } else if (naming || sim.ukUnlocked(game)) {
        controls = `${naming ? '<p class="muted">Choose a city for your existing location at no cost.</p>' : ''}
            <label for="branchCity">${label}</label>
            <select id="branchCity"><option value="">Choose a UK city</option>${options(remaining)}</select>
            <button data-action="${naming ? 'name-location' : 'expand'}" ${!naming && cost > game.money ? 'disabled' : ''}>
                ${naming ? 'Set location' : 'Open branch for ' + cash(cost)}</button>
            ${!naming && cost > game.money ? '<p class="muted">You need another ' + cash(cost - game.money) + ' in cash.</p>' : ''}
            <p id="errorMessage" role="alert"></p>`;
    }
    return `<section class="content-panel locations">
        <p class="eyebrow">EXPANSION</p><h2>UK locations</h2>
        <p class="muted">Each new branch adds 12% of base demand. Current bonus +${game.expansions * 12}%.</p>
        ${game.cities.length > 1 ? '<div class="description-block"><span>Branches</span><p>' + esc(game.cities.slice(1).join(', ')) + '</p></div>' : ''}
        ${controls}
        ${sim.ukUnlocked(game) ? '' : expansionProgress('UK expansion', sim.ukTarget)}
        <div class="description-block"><h2>International markets</h2>
        ${game.strategy.countries.length ? '<p>Operating in ' + esc(game.strategy.countries.join(', ')) + '</p>' : ''}
        ${sim.overseasUnlocked(game) ? '<button class="secondary-button" data-action="markets">View overseas markets ↗</button>'
            : expansionProgress('Overseas expansion', sim.overseasTarget)}</div>
    </section>`;
}

function companyPage() {
    if (!game) return setup();
    return header('COMPANY PROFILE', 'My Business') + stats() + `
        <section class="content-panel profile-panel">
            <p class="eyebrow">COMPANY DETAILS</p><h2>${esc(game.name)}</h2>
            <div class="detail-grid">
                ${detail('Industry', esc(game.industry))}${detail('Trading week', units(game.week))}
                ${detail('Products', units(game.products.length))}${detail('Employees', units(game.employees.length))}
                ${detail('Headquarters', esc(game.cities[0] || 'Choose below'))}
                ${detail('UK locations', units(game.expansions + 1))}
                ${detail('Units sold', units(game.products.reduce((n, p) => n + p.unitsSold, 0)))}
            </div>
            <div class="description-block"><span>Industry advantage</span><p>${sim.sector(game).perk}</p></div>
            <div class="description-block"><span>What your company does</span><p>${esc(game.description)}</p></div>
            <details><summary>How is the company valued?</summary><p class="muted">We add cash, stock at cost, prepaid orders, acquisition values, half of product development spending,
                £6,000 per extra location, half of any positive lifetime profit and £200 per reputation point. Outstanding loans are subtracted. The minimum value is £0.</p></details>
        </section>
        ${locationPanel()}
        <section class="content-panel danger-panel"><h2>Business controls</h2>
            <p class="muted">${PRACTICE ? 'Resetting only clears this practice run.' : 'Resetting permanently deletes this company from this browser.'}</p>
            <button class="danger-button" data-action="reset">Reset and start a new business</button>
        </section>`;
}

function productForm() {
    return header('PRODUCT DEVELOPMENT', 'Create your product', false) + `
        <form class="setup-panel" id="launch" novalidate>
            <p class="eyebrow">PRODUCT DESIGN</p><h2>What are you creating?</h2>
            <p class="setup-description">You have ${cash(game.money)}. Pay for development once and production for each unit sold.</p>
            <label for="productName">Product name</label><input id="productName" maxlength="50" placeholder="e.g. Nova One" required>
            <label for="productCategory">Product category</label>
            <select id="productCategory" required><option value="">Choose a category</option>${options(categories)}</select>
            <label for="productDescription">Product description</label>
            <textarea id="productDescription" maxlength="240" placeholder="What does your product do?" required></textarea>
            <div class="form-grid">
                <div><label for="developmentCost">Development budget</label>
                    <input id="developmentCost" type="number" min="100" max="${Math.max(0, game.money)}" step="0.01" value="${Math.min(5000, Math.max(100, game.money))}" required></div>
                <div><label for="unitCost">Production cost per unit</label>
                    <input id="unitCost" type="number" min="0.01" max="1000000" step="0.01" value="${sim.round(20 * sim.sector(game).scale)}" required></div>
                <div><label for="sellingPrice">Selling price</label>
                    <input id="sellingPrice" type="number" min="0.01" max="1000000" step="0.01" value="${sim.round(49 * sim.sector(game).scale)}" required></div>
            </div>
            <p class="muted preview" id="priceGuide" aria-live="polite"></p>
            <div class="button-row"><button>Launch product ↗</button>
                <button type="button" class="secondary-button" data-action="cancel-product">Cancel</button></div>
            <p id="errorMessage" role="alert"></p>
        </form>`;
}

function priceGuide() {
    const budget = Number(value('developmentCost'));
    const unitCost = Number(value('unitCost'));
    const price = Number(value('sellingPrice'));
    if (!sim.validAmount(budget, 100, game.money) || !sim.validAmount(unitCost) || !sim.validAmount(price)) {
        byId('priceGuide').textContent = 'Enter a valid budget, cost and selling price to see your margin.';
        return;
    }
    const guide = sim.referencePrice(budget, game);
    if (price > guide * 10) {
        byId('priceGuide').textContent = 'The guide price is ' + cash(guide) + '. No one will buy at more than ten times that price.';
        return;
    }
    const actual = Math.max(0.01, sim.round(unitCost * sim.productionFactor(game)));
    byId('priceGuide').textContent = 'Guide price ' + cash(guide) + '. ' +
        (price < actual ? 'Each sale loses ' + cash(actual - price) : 'Each sale earns ' + cash(price - actual)) +
        ' at this week’s production cost before wages. Higher prices reduce demand.';
}

function productsPage() {
    const cards = game.products.map(p => `
        <article class="item-card">
            <div class="item-card-heading"><div><span class="number">${esc(p.category)}</span><h3>${esc(p.name)}</h3></div>
                <span class="status ${p.active ? 'status-live' : 'status-paused'}">${p.active ? 'On sale' : 'Paused'}</span>
            </div>
            <p class="muted">${esc(p.description)}</p>
            <div class="detail-grid compact-grid">
                ${detail('Selling price', cash(p.price))}${detail('Current unit cost', cash(Math.max(0.01, sim.round(p.unitCost * sim.productionFactor(game,p)))))}
                ${detail('Guide price', cash(sim.referencePrice(p.developmentCost, game, p)))}
                ${detail('Last week', units(p.lastSold) + ' sold')}
                ${detail('In stock', units(p.stock))}${detail('Missed orders', units(p.missed))}
                ${detail('Units sold', units(p.unitsSold))}${detail('Sales revenue', cash(p.revenue))}
            </div>
            <div class="button-row">
                <a class="inline-link" href="#warehouse">Manage stock</a>
                <button class="secondary-button" data-action="edit-price" data-id="${esc(p.id)}">Change price</button>
                <button class="secondary-button" data-action="toggle-product" data-id="${esc(p.id)}">${p.active ? 'Pause sales' : 'Resume sales'}</button>
            </div>
            <p class="muted">Product design · ${sim.strategyAPI.featureOptions[p.features].name}</p>
            <a class="inline-link" href="#strategy">Customise product design</a>
            ${researchPanel(p)}
        </article>`);
    return header('PRODUCT PORTFOLIO', 'Products') + `
        <div class="section-heading page-intro"><div><p class="eyebrow">YOUR RANGE</p><h2>Manage your products</h2></div>
            <button data-action="new-product">Develop a product ↗</button></div>
        <div class="item-grid">${cards.join('') || empty('No products yet', 'Create your first product to start trading.')}</div>`;
}

function marketingPage() {
    const cards = game.campaigns.slice().reverse().map(c => `
        <article class="item-card"><div class="item-card-heading">
            <div><span class="number">${esc(c.channel)}</span><h3>${esc(c.name)}</h3></div>
            <span class="status ${c.weeksRemaining ? 'status-live' : 'status-paused'}">
                ${c.weeksRemaining ? c.weeksRemaining + (c.weeksRemaining === 1 ? ' week left' : ' weeks left') : 'Completed'}
            </span></div>
            <div class="detail-grid compact-grid">${detail('Budget spent', cash(c.budget))}${detail('Base demand', '+' + c.boost.toFixed(1))}</div>
        </article>`);
    return header('CUSTOMER GROWTH', 'Marketing') + `
        <form class="setup-panel" id="campaign" novalidate>
            <p class="eyebrow">NEW CAMPAIGN</p><h2>Reach more customers</h2>
            <p class="setup-description">Pay once for four weeks of extra demand. You have ${cash(game.money)} available.</p>
            <label for="campaignName">Campaign name</label><input id="campaignName" maxlength="50" placeholder="e.g. Summer launch" required>
            <label for="campaignChannel">Marketing channel</label><select id="campaignChannel">${options(Object.keys(sim.channels))}</select>
            <label for="campaignBudget">Campaign budget</label>
            <input id="campaignBudget" type="number" min="100" max="${Math.max(0, game.money)}" step="0.01" value="1000" required>
            <p class="muted preview" id="boostGuide" aria-live="polite"></p>
            <button>Launch campaign ↗</button><p id="errorMessage" role="alert"></p>
        </form>
        <section class="lower-section"><div class="section-heading"><h2>Your campaigns</h2></div>
            <div class="item-grid">${cards.join('') || empty('No campaigns yet', 'Launch a campaign to increase customer demand.')}</div>
        </section>`;
}

function boostGuide() {
    const budget = Number(value('campaignBudget'));
    byId('boostGuide').textContent = !game.products.some(p => p.active)
        ? 'No products are on sale. The campaign will still use a week every time you advance.'
        : sim.validAmount(budget, 100, game.money)
            ? '+' + sim.campaignBoost(budget, value('campaignChannel')).toFixed(1) +
                ' potential customers a week before pricing, staff and competition. Each campaign adds up to 50.'
            : 'Enter a budget of at least £100 within your available cash.';
}

function employeesPage() {
    const payroll = sim.payroll(game);
    const cards = game.employees.map(e => `
        <article class="item-card"><div class="item-card-heading">
            <div><span class="number">${esc(e.role)}</span><h3>${esc(e.name)}</h3></div>
            <span class="status ${e.morale < 35 ? 'negative' : 'status-live'}">${sim.grades[e.level]}</span></div>
            <div class="detail-grid compact-grid">
                ${detail('Morale', e.morale + ' / 100', e.morale < 35 ? 'negative' : '')}
                ${detail('Effectiveness', Math.round(sim.performance(e) * 100) + '%')}
                ${detail('Weekly salary', cash(e.salary))}${detail('Annual salary', cash(e.salary * 52))}
            </div>
            <p class="muted">Training ${e.skill}/3 · Standard pay ${cash(sim.salaries[e.role] || 400)}
                ${e.salary < (sim.salaries[e.role] || 400) ? '<span class="negative"> · Underpaid</span>' : ''}</p>
            <div class="button-row">
                <button data-action="train" data-id="${esc(e.id)}" ${e.skill >= 3 || game.money < sim.trainingCost(e) ? 'disabled' : ''}>
                    ${e.skill >= 3 ? 'Fully trained' : 'Train · ' + cash(sim.trainingCost(e))}</button>
                <button class="secondary-button" data-action="promote" data-id="${esc(e.id)}" ${e.level >= 2 || e.skill <= e.level ? 'disabled' : ''}>
                    ${e.level >= 2 ? 'Lead grade' : e.skill > e.level ? 'Promote' : 'Train to promote'}</button>
            </div>
            <button class="danger-button" data-action="fire" data-id="${esc(e.id)}">Remove employee</button>
        </article>`);
    return header('YOUR TEAM', 'Employees') + `
        <section class="stats">
            ${stat('TEAM SIZE', units(game.employees.length), 'Current employees')}
            ${stat('WEEKLY PAYROLL', cash(payroll), 'Paid every week')}
            ${stat('ANNUAL PAYROLL', cash(payroll * 52), 'Estimated yearly wages')}
            ${stat('AVAILABLE CAPITAL', cash(game.money), 'Cash available')}
        </section>
        <form class="setup-panel" id="hire" novalidate>
            <p class="eyebrow">RECRUITMENT</p><h2>Hire a team member</h2>
            <p class="setup-description">Wages are paid every week. Below standard pay, morale falls by 9 each week.
                Morale below 35 reduces effectiveness by 30%. Staff resign at zero. Training and promotions improve morale and performance.</p>
            <label for="employeeName">Employee name</label><input id="employeeName" maxlength="40" placeholder="e.g. Alex Morgan" required>
            <label for="employeeRole">Role</label><select id="employeeRole">${options(Object.keys(sim.salaries))}</select>
            <p class="muted preview" id="roleGuide"></p>
            <label for="employeeSalary">Weekly salary</label>
            <input id="employeeSalary" type="number" min="100" max="10000" step="0.01" value="${sim.salaries.Sales}" required>
            <button>Hire employee ↗</button><p id="errorMessage" role="alert"></p>
        </form>
        <section class="lower-section"><div class="section-heading"><h2>Your employees</h2></div>
            <div class="item-grid">${cards.join('') || empty('Your team is empty', 'Hire a team member to support your business.')}</div>
        </section>`;
}

function roleGuide() {
    const role = value('employeeRole');
    byId('employeeSalary').value = sim.salaries[role];
    byId('roleGuide').textContent = {
        Management: 'Each manager improves other staff effectiveness by 10%, up to 30% extra.',
        Sales: 'Adds 10 potential customers per week before other effects.',
        Marketing: 'Adds 20% to the reach of active campaigns, up to 100% extra.',
        Operations: 'Cuts production costs by 5% of the base cost, up to 25% off.',
        'Product development': 'Raises demand by 8% of base demand, up to 50% extra. One full-strength developer cuts new research by a week.'
    }[role];
}

function financesPage() {
    const f = game.finances;
    const profit = sim.round(f.revenue - f.expenses);
    const filename = game.name.replace(/[^a-z0-9_-]/gi, '-').toLowerCase() + '-transactions.csv';
    csvURL = URL.createObjectURL(new Blob([sim.exportCSV(game)], { type: 'text/csv;charset=utf-8' }));
    return header('CASH FLOW &amp; PERFORMANCE', 'Finances') + `
        <section class="stats">
            ${stat('CASH BALANCE', cash(game.money), 'Available funds')}
            ${stat('TOTAL REVENUE', cash(f.revenue), 'Money earned from sales')}
            ${stat('TOTAL EXPENSES', cash(f.expenses), 'All one-off and weekly costs')}
            ${stat('NET PROFIT', cash(profit), 'Revenue minus expenses', tone(profit))}
        </section>
        ${Trends.panel(game)}
        ${bankPanel()}
        <section class="content-panel finance-panel">
            <div class="section-heading page-intro"><h2>Transaction history</h2>
                <a class="secondary-button export-link" href="${esc(csvURL)}" download="${esc(filename)}">Export transactions (CSV)</a></div>
            <p class="muted">Starting capital and loan payments of principal are excluded from profit. Interest counts as a cost.
                Stored units count as an expense when sold, so your cash flow may differ from your profit.
                ${f.trimmed ? 'The ledger and CSV contain the latest ' + units(f.transactions.length) + ' saved entries. Totals cover all weeks.' : ''}</p>
            <div class="transaction-list" id="ledger">${f.transactions.slice(0, 50).map(transactionRow).join('') || empty('No transactions yet', 'Your activity will appear here.')}</div>
            ${f.transactions.length > 50 ? '<button class="secondary-button" data-action="more">Show older transactions</button>' : ''}
        </section>`;
}

function competitionPage() {
    const rankings = sim.rankings(game);
    const position = rankings.findIndex(r => r.player) + 1;
    const total = rankings.reduce((sum, r) => sum + r.lastSold, 0);
    const cards = rankings.map((r, i) => {
        const share = total ? r.lastSold / total * 100 : 0;
        return `<article class="item-card ${r.player ? 'player-card' : ''}"><div class="item-card-heading">
            <div><span class="number">${r.player ? 'YOUR COMPANY' : 'RIVAL BUSINESS'}</span><h3>${esc(r.name)}</h3></div>
            <span class="status ${r.player ? 'status-live' : 'status-paused'}">#${i + 1}</span></div>
            <div class="detail-grid compact-grid">
                ${detail('Sales revenue', cash(r.revenue))}${detail('Units sold', units(r.unitsSold))}
                ${detail('Reputation', r.reputation.toFixed(2) + ' / 100')}${detail('Score', units(r.score))}
            </div>
            ${!r.player ? `<p class="muted">${esc(r.move)} · ${units(r.lines)} ${r.lines === 1 ? 'product' : 'products'} · Current price ${cash(r.averagePrice)}</p>` : ''}
            ${total ? `<div class="market-share"><span>Last week · ${units(r.lastSold)} sold</span><strong>${share.toFixed(1)}% share</strong></div>
                <progress value="${share}" max="100" aria-label="Share of units sold last week"></progress>` : ''}
        </article>`;
    });
    return header('MARKET POSITION', 'Competition') + `
        <section class="content-panel"><p class="eyebrow">INDUSTRY RANKING</p><h2>You are #${position} of ${rankings.length}</h2>
            <p class="muted">Rival prices and product ranges are reducing demand by ${(sim.rivalPressure(game)*100).toFixed(1)}% this week.
                Sales take customers from your rivals, who can respond with price cuts or new launches.
                Rankings use total revenue in pounds plus 20 points per unit sold and 100 per reputation point.</p>
        </section>
        <section class="lower-section"><div class="section-heading"><h2>Businesses in ${esc(game.industry)}</h2></div>
            <div class="item-grid">${cards.join('')}</div>
        </section>`;
}

function submit(event) {
    event.preventDefault();
    const form = event.target.id;
    if (form === 'strategyOrder') return strategyOrder();
    if (form === 'strategyBid') return strategyBid();
    if (form === 'batch') return orderBatch(event.target);
    if (form === 'create' && !game) {
        const name = value('companyName');
        const industry = value('industry');
        const description = value('description');
        if (!name || !industry || !description) return formError('Please complete all fields.');
        const city = value('city');
        if (!sim.ukCities.includes(city)) return formError('Choose a UK city for your headquarters.');
        game = sim.migrate({ name, industry, description, cities: [city], products: [],
            strategy: { exchangeRates: sim.strategyAPI.rollExchangeRates() } });
        finish('new-product');
    } else if (form === 'launch') {
        const product = {
            name: value('productName'), category: value('productCategory'), description: value('productDescription'),
            developmentCost: Number(value('developmentCost')), unitCost: Number(value('unitCost')),
            price: Number(value('sellingPrice'))
        };
        if (!product.name || !product.category || !product.description) return formError('Please complete all product details.');
        if (game.money < 100) return formError('You need at least £100 to develop a product.');
        if (!sim.validAmount(product.developmentCost, 100, game.money)) return formError('Enter a budget from £100 to ' + cash(game.money) + ' in pounds and pence.');
        if (!sim.launch(game, product)) return formError('Unit cost and selling price must each be between £0.01 and £1,000,000 with up to two decimal places.');
        finish('products', product.name + ' is on sale. Advance a week to start trading.');
    } else if (form === 'campaign') {
        const name = value('campaignName');
        if (!name) return formError('Give your campaign a name.');
        if (game.money < 100) return formError('You need at least £100 to launch a campaign.');
        if (!sim.campaign(game, name, value('campaignChannel'), Number(value('campaignBudget')))) {
            return formError('Enter a budget from £100 to ' + cash(game.money) + ' in pounds and pence.');
        }
        finish('marketing', name + ' launched. It will run for four weeks.');
    } else if (form === 'hire') {
        const name = value('employeeName');
        if (!name) return formError('Enter an employee name.');
        if (!sim.hire(game, name, value('employeeRole'), Number(value('employeeSalary')))) {
            return formError('Enter a weekly salary from £100 to £10,000 in pounds and pence.');
        }
        finish('employees', name + ' has joined your team. Wages are paid each week.');
    }
}

function ask(title, copy, label, onConfirm, price = null) {
    dialog.className = '';
    dialog.innerHTML = `<form class="setup-panel" novalidate><h2 id="dialogTitle">${esc(title)}</h2>
        <p class="muted">${esc(copy)}</p>
        ${price === null ? '' : `<label for="newPrice">New selling price</label>
            <input id="newPrice" type="number" min="0.01" max="1000000" step="0.01" value="${esc(price)}" required autofocus>`}
        <p id="dialogError" role="alert" class="negative"></p>
        <div class="button-row">
            <button type="button" class="secondary-button" id="cancel" ${price === null ? 'autofocus' : ''}>Cancel</button>
            <button>${esc(label)}</button>
        </div></form>`;
    byId('cancel').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = event => {
        event.preventDefault();
        const next = price === null ? null : Number(value('newPrice'));
        if (price !== null && !sim.validAmount(next)) {
            byId('dialogError').textContent = 'Enter £0.01 to £1,000,000 with up to two decimal places.';
            return;
        }
        dialog.close();
        onConfirm(next);
    };
    dialog.showModal();
}

function action(event) {
    const el = event.target.closest('button[data-action]');
    if (!el) return;
    if (el.dataset.action.startsWith('strategy-')) return strategyAction(el);
    if (el.dataset.action === 'metric') return Trends.choose(game, el);
    const p = game?.products.find(item => item.id === el.dataset.id);
    switch (el.dataset.action) {
        case 'research': {
            const offer = sim.researchOffer(game,p);
            ask('Research ' + offer.name + '?', 'Invest ' + cash(offer.cost) + ' in ' + p.name + '. ' + offer.effect,
                'Start research', () => {
                    if (sim.research(game,p)) finish('products', offer.name + ' research started for ' + p.name + '.');
                });
            break;
        }
        case 'borrow': {
            const index = Number(el.dataset.id);
            const offer = sim.loanOffers[index];
            const due = sim.payment({ balance: offer.amount, weeksLeft: offer.weeks });
            ask('Borrow ' + cash(offer.amount) + '?', 'The first payment of ' + cash(due.total) +
                ' is due when you advance. Pay back the principal over ' + offer.weeks + ' weeks plus ' + (sim.loanRate(game)*100).toFixed(2) + '% weekly interest on the balance.',
                'Take loan', () => {
                    if (sim.borrow(game, index)) finish('finances', 'Loan received. Your next payment is ' + cash(due.total) + '.');
                });
            break;
        }
        case 'payoff':
            ask('Pay off the loan?', 'Repay ' + cash(game.loan.balance) + ' now without further interest.', 'Pay off loan', () => {
                if (sim.payOff(game)) finish('finances', 'Your company is debt free.');
            });
            break;
        case 'stock-mode':
            p.stockOnly = !p.stockOnly;
            finish('warehouse', p.name + (p.stockOnly ? ' will only sell units in stock.' : ' will be made to order when stock runs out.'));
            break;
        case 'warehouse-upgrade':
            ask('Add 250 storage spaces?', 'Pay ' + cash(sim.warehousePrice(game)) + ' once to expand the warehouse.', 'Expand warehouse', () => {
                if (sim.growWarehouse(game)) finish('warehouse', 'Warehouse expanded.');
            });
            break;
        case 'create': navigate('business'); break;
        case 'new-product': navigate('new-product'); break;
        case 'cancel-product': navigate('products'); break;
        case 'competition': navigate('competition'); break;
        case 'advance': planWeek(); break;
        case 'markets':
            navigate('strategy');
            byId('internationalMarkets').scrollIntoView({ block: 'start' });
            break;
        case 'name-location':
        case 'expand': {
            const city = value('branchCity');
            if (!sim.ukCities.includes(city) || game.cities.includes(city)) return formError('Choose an available UK city.');
            const naming = el.dataset.action === 'name-location';
            const cost = sim.expansionCost(game);
            ask(naming ? 'Set ' + city + ' as your ' + (game.cities.length ? 'branch' : 'headquarters') + '?' : 'Open a branch in ' + city + '?',
                naming ? 'This location is permanent. There is no charge.' :
                    'This costs ' + cash(cost) + ' and will leave you with ' + cash(game.money - cost) + '.',
                naming ? 'Set location' : 'Open branch', () => {
                    if (naming && sim.nameLocation(game, city)) finish('business', 'Location set to ' + city + '.');
                    else if (!naming && sim.expand(game, city)) finish('business', city + ' branch opened. Your demand bonus is now +' + game.expansions * 12 + '%.');
                    else formError('This location is unavailable. Check your cash and company value.');
                });
            break;
        }
        case 'toggle-product':
            p.active = !p.active;
            finish('products', p.name + (p.active ? ' is back on sale.' : ' has been paused.'));
            break;
        case 'edit-price':
            ask('Change price', p.name + ' has a unit cost of ' + cash(Math.max(0.01, sim.round(p.unitCost * sim.productionFactor(game,p)))) + ' and a guide price of ' +
                cash(sim.referencePrice(p.developmentCost, game, p)) + '.', 'Save price', price => {
                    p.price = price;
                    finish('products', p.name + ' is now priced at ' + cash(price) + '.');
                }, p.price);
            break;
        case 'train':
        case 'promote': {
            const e = game.employees.find(e => e.id === el.dataset.id);
            const training = el.dataset.action === 'train';
            const copy = training ? 'Spend ' + cash(sim.trainingCost(e)) + ' to add 20% of base effectiveness and 12 morale.'
                : 'Weekly pay rises to ' + cash(sim.payAfterPromotion(e)) + '. They gain 30% of base effectiveness and 20 morale.';
            const verb = training ? 'Train' : 'Promote';
            ask(verb + ' ' + e.name + '?', copy, verb, () => {
                if (training ? sim.train(game, e) : sim.promote(game, e)) finish('employees', e.name + (training ? ' completed training.' : ' was promoted.'));
            });
            break;
        }
        case 'fire': {
            const employee = game.employees.find(e => e.id === el.dataset.id);
            ask('Remove employee?', employee.name + ' will leave your team and stop receiving wages.', 'Remove employee', () => {
                game.employees = game.employees.filter(e => e !== employee);
                finish('employees', employee.name + ' has left the company.');
            });
            break;
        }
        case 'reset':
            ask('Reset this ' + (PRACTICE ? 'practice run' : 'business') + '?',
                'All progress in this ' + (PRACTICE ? 'practice run' : 'saved company') + ' will be permanently deleted.',
                'Reset game', () => {
                    if (!save(true)) return;
                    game = null;
                    unreadable = false;
                    navigate('dashboard', 'Reset complete. You can start a new company.');
                });
            break;
        case 'more':
            byId('ledger').insertAdjacentHTML('beforeend', game.finances.transactions.slice(50).map(transactionRow).join(''));
            el.remove();
            break;
    }
}

main.addEventListener('submit', submit);
main.addEventListener('click', action);
main.addEventListener('pointermove', e => Trends.pointer(game, e));
main.addEventListener('input', e => {
    if (e.target.id === 'batchSize') batchGuide();
    if (e.target.id === 'trendWeek') Trends.select(game, Number(e.target.value));
    if (['developmentCost', 'sellingPrice', 'unitCost'].includes(e.target.id)) priceGuide();
    if (e.target.id === 'campaignBudget') boostGuide();
});
main.addEventListener('change', e => {
    if (e.target.id === 'industry') byId('industryGuide').textContent = sim.sectors[e.target.value]?.perk || '';
    if (e.target.id === 'batchItem') batchGuide();
    if (e.target.id === 'trendRange') Trends.range(game, Number(e.target.value));
    if (e.target.id === 'employeeRole') roleGuide();
    if (e.target.id === 'campaignChannel') boostGuide();
});
document.querySelector('.sidebar nav').addEventListener('click', event => {
    const link = event.target.closest('a[data-page]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!game && link.dataset.page !== 'dashboard' && byId('create')) {
        message('notice', 'Complete your company details to start playing.');
        return;
    }
    navigate(link.dataset.page);
});
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
byId('mode').innerHTML = PRACTICE
    ? '<div class="mode-bar practice"><span>Practice · Saved in this tab only</span><a href="./">Back to game</a></div>'
    : '<div class="mode-bar"><span>Autosave on this device</span><a href="?practice=1">Try practice mode</a></div>';
show(location.hash.slice(1));
