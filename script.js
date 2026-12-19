'use strict';
const STARTING_CAPITAL = 50000;
const STORAGE_KEY = 'venturelyBusiness';
const NAV = ['dashboard', 'business', 'products', 'marketing', 'competition', 'employees', 'finances'];
const MAIN = document.querySelector('.main-content');

function round(value) { return Math.round((Number(value) + Number.EPSILON) * 100) / 100; }
function num(value, fallback) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
}
function cash(value) {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(num(value, 0));
}
function makeCompetitors(industry) {
    return [
        { id: 'rival-northstar', name: 'Northstar Group', industry: industry, reputation: 34, averagePrice: 32, unitsSold: 0, revenue: 0 },
        { id: 'rival-brightline', name: 'Brightline Industries', industry: industry, reputation: 27, averagePrice: 26, unitsSold: 0, revenue: 0 },
        { id: 'rival-apex', name: 'Apex Works', industry: industry, reputation: 41, averagePrice: 39, unitsSold: 0, revenue: 0 }
    ];
}
function expansionCost() { return 12000 + business.expansions * 8000; }

function migrate(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.products)) return null;
    const f = data.finances || {};
    const savedRivals = Array.isArray(data.competitors) ? data.competitors : [];
    const competitors = makeCompetitors(data.industry).map(function (rival) {
        const r = savedRivals.find(item => item && item.id === rival.id);
        if (r) {
            rival.reputation = Math.max(0, Math.min(100, num(r.reputation, rival.reputation)));
            rival.averagePrice = Math.max(0.01, round(num(r.averagePrice, rival.averagePrice)));
            rival.unitsSold = Math.max(0, Math.floor(num(r.unitsSold, 0)));
            rival.revenue = Math.max(0, round(num(r.revenue, 0)));
        }
        return rival;
    });
    return {
        name: String(data.name || 'My Business'),
        industry: String(data.industry || 'Other Services'),
        description: String(data.description || ''),
        money: round(num(data.money, STARTING_CAPITAL)),
        reputation: Math.max(0, Math.min(100, num(data.reputation, 0))),
        week: Math.max(1, Math.floor(num(data.week, 1))),
        expansions: Math.max(0, Math.floor(num(data.expansions, 0))),
        competitors,
        products: data.products.map(function (p, i) {
            p = p || {};
            return {
                id: String(p.id || 'p-' + i + '-' + Date.now()), name: String(p.name || 'Unnamed product'),
                category: String(p.category || 'Other'), description: String(p.description || ''),
                developmentCost: round(num(p.developmentCost, 0)),
                unitCost: round(num(p.unitCost, Math.max(0.01, num(p.price, 1) * 0.4))),
                price: round(num(p.price, 1)), unitsSold: Math.max(0, Math.floor(num(p.unitsSold, 0))),
                revenue: round(num(p.revenue, 0)), active: p.active !== false
            };
        }),
        employees: Array.isArray(data.employees) ? data.employees.map(function (e, i) {
            e = e || {};
            return { id: String(e.id || 'e-' + i), name: String(e.name || 'Team member'), role: String(e.role || 'Operations'), salary: round(Math.max(0, num(e.salary, 400))) };
        }) : [],
        campaigns: Array.isArray(data.campaigns) ? data.campaigns.map(function (c, i) {
            c = c || {};
            return { id: String(c.id || 'c-' + i), name: String(c.name || 'Marketing campaign'), channel: String(c.channel || 'Social media'), budget: round(num(c.budget, 0)), boost: Math.max(0, num(c.boost, 0)), weeksRemaining: Math.max(0, Math.floor(num(c.weeksRemaining, 0))) };
        }) : [],
        finances: {
            revenue: round(num(f.revenue, 0)), expenses: round(num(f.expenses, 0)),
            transactions: Array.isArray(f.transactions) ? f.transactions.slice(0, 100) : []
        }
    };
}
function loadGame() {
    try { return migrate(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
    catch (error) { console.warn('Could not load Venturely save:', error); return null; }
}
let business = loadGame();
let page = 'dashboard';

function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(business)); }
    catch (error) { console.warn('Could not save Venturely:', error); notice('Your browser could not save this change. Check its storage settings.', 'error'); }
}
function setPage(content) { MAIN.innerHTML = content; }
function activeNav(which) {
    document.querySelectorAll('.sidebar nav a').forEach(function (a) {
        const active = a.dataset.page === which;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
}
function header(label, title) {
    const right = business
        ? '<div class="header-actions"><span class="week-pill">WEEK ' + business.week + '</span><button class="small-button" data-action="advance">Advance week ↗</button></div>'
        : '<div class="profile"><div class="avatar">J</div><span>My Account</span></div>';
    return '<header class="topbar"><div><p class="eyebrow">' + esc(label) + '</p><h1>' + esc(title) + '</h1></div>' + right + '</header>';
}
function notice(message, type) {
    const old = document.querySelector('.notice');
    if (old) old.remove();
    const n = document.createElement('div');
    n.className = 'notice ' + (type || 'success');
    n.textContent = message;
    MAIN.prepend(n);
}
function error(message) {
    const el = document.getElementById('errorMessage');
    if (el) el.textContent = message; else notice(message, 'error');
}
function valueOfCompany() {
    const assets = business.products.reduce(function (sum, p) { return sum + p.developmentCost * 0.5; }, 0);
    const profit = business.finances.revenue - business.finances.expenses;
    return Math.max(0, business.money + assets + business.expansions * 6000 + Math.max(0, profit) * 0.5 + business.reputation * 200);
}
function stats() {
    return '<section class="stats">' +
        '<div class="stat-card"><span>AVAILABLE CAPITAL</span><h3>' + cash(business.money) + '</h3><small>Cash available</small></div>' +
        '<div class="stat-card"><span>COMPANY VALUE</span><h3>' + cash(valueOfCompany()) + '</h3><small>Cash, product assets and goodwill</small></div>' +
        '<div class="stat-card"><span>LIFETIME REVENUE</span><h3>' + cash(business.finances.revenue) + '</h3><small>Revenue earned from sales</small></div>' +
        '<div class="stat-card"><span>REPUTATION</span><h3>' + business.reputation.toFixed(1) + ' / 100</h3><small>Earned through business performance</small></div></section>';
}
function transactionRow(t) {
    const amount = num(t.amount, 0);
    return '<div class="transaction-row"><div><strong>' + esc(t.description || 'Transaction') + '</strong><small>' + esc(t.date || '') + '</small></div><strong class="' + (amount >= 0 ? 'positive' : 'negative') + '">' + (amount >= 0 ? '+' : '') + cash(amount) + '</strong></div>';
}
function landing() {
    page = 'dashboard'; activeNav(page);
    if (business) return dashboard();
    setPage(header('BUSINESS MANAGEMENT', 'Dashboard') +
        '<section class="welcome"><div><p class="eyebrow">YOUR NEXT BIG IDEA STARTS HERE</p><h2>Build something<br><span>worth building.</span></h2><p>Create a company, develop products and turn your idea into a successful business.</p><button data-action="create">Create your business ↗</button></div><div class="welcome-graphic"><div class="graphic-circle"></div><div class="graphic-card"><span>YOUR FUTURE COMPANY</span><strong>01</strong><small>START SOMETHING NEW</small></div></div></section>' +
        '<section class="stats"><div class="stat-card"><span>AVAILABLE CAPITAL</span><h3>' + cash(STARTING_CAPITAL) + '</h3><small>Your starting funds</small></div><div class="stat-card"><span>COMPANY VALUE</span><h3>' + cash(0) + '</h3><small>Not established yet</small></div><div class="stat-card"><span>PRODUCTS</span><h3>0</h3><small>Nothing launched yet</small></div><div class="stat-card"><span>REPUTATION</span><h3>0 / 100</h3><small>Build your reputation</small></div></section>' +
        '<section class="lower-section"><div class="section-heading"><p class="eyebrow">GET STARTED</p><h2>Your business journey</h2></div><div class="journey-grid"><div class="journey-card"><span class="number">01</span><h3>Choose your industry</h3><p>Decide what kind of company you want to create.</p></div><div class="journey-card"><span class="number">02</span><h3>Develop a product</h3><p>Create something customers actually want.</p></div><div class="journey-card"><span class="number">03</span><h3>Grow your company</h3><p>Make decisions, compete and expand.</p></div></div></section>');
}
function dashboard() {
    if (!business) return landing();
    page = 'dashboard'; activeNav(page);
    const units = business.products.reduce(function (n, p) { return n + p.unitsSold; }, 0);
    const activeCampaigns = business.campaigns.filter(function (c) { return c.weeksRemaining > 0; }).length;
    const activity = business.finances.transactions.length
        ? '<div class="transaction-list">' + business.finances.transactions.slice(0, 5).map(transactionRow).join('') + '</div>'
        : '<p class="muted">Launch a product and advance the week to make your first sales.</p>';
    setPage(header('BUSINESS MANAGEMENT', 'Dashboard') +
        '<section class="welcome"><div><p class="eyebrow">YOUR COMPANY</p><h2>' + esc(business.name) + '</h2><p>' + esc(business.description) + '</p><div class="button-row"><button data-action="new-product">Develop a product ↗</button><button class="secondary-button" data-action="advance">Advance week ↗</button></div></div><div class="welcome-graphic"><div class="graphic-circle"></div><div class="graphic-card"><span>YOUR COMPANY</span><strong>' + String(business.products.length).padStart(2, '0') + '</strong><small>PRODUCTS DEVELOPED</small></div></div></section>' +
        stats() + '<section class="lower-section"><div class="section-heading"><p class="eyebrow">YOUR COMPANY</p><h2>Business overview</h2></div><div class="journey-grid"><div class="journey-card"><span class="number">INDUSTRY</span><h3>' + esc(business.industry) + '</h3><p>Your chosen business sector.</p></div><div class="journey-card"><span class="number">PRODUCTS SOLD</span><h3>' + units.toLocaleString('en-GB') + ' units</h3><p>Total sales since launch.</p></div><div class="journey-card"><span class="number">MARKETING</span><h3>' + activeCampaigns + ' active</h3><p>Campaigns currently attracting customers.</p></div></div><section class="content-panel"><div class="section-heading"><p class="eyebrow">PERFORMANCE</p><h2>Latest activity</h2></div>' + activity + '</section></section>');
}
function companySetup() {
    if (business) return companyPage();
    page = 'business'; activeNav(page);
    setPage(header('NEW VENTURE', 'Create your business') +
        '<section class="setup-panel"><p class="eyebrow">STEP 01 / COMPANY DETAILS</p><h2>Let\'s build your company.</h2><p class="setup-description">Choose a name and industry. You start with ' + cash(STARTING_CAPITAL) + '.</p>' +
        '<label for="companyName">Company name</label><input id="companyName" maxlength="40" placeholder="e.g. Nova Technologies">' +
        '<label for="industry">Choose your industry</label><select id="industry"><option value="">Select an industry</option><option>Technology</option><option>Fashion &amp; Clothing</option><option>Food &amp; Drink</option><option>Automotive</option><option>Entertainment</option><option>Health &amp; Fitness</option><option>Retail</option><option>Other Services</option></select>' +
        '<label for="description">What will your company do?</label><textarea id="description" maxlength="240" placeholder="Describe your business idea..."></textarea><button data-action="save-company">Continue ↗</button><p id="errorMessage" class="form-error" aria-live="polite"></p></section>');
}
function companyPage() {
    if (!business) return companySetup();
    page = 'business'; activeNav(page);
    const units = business.products.reduce(function (n, p) { return n + p.unitsSold; }, 0);
    setPage(header('COMPANY PROFILE', 'My Business') + stats() +
        '<section class="content-panel profile-panel"><div class="section-heading"><p class="eyebrow">COMPANY DETAILS</p><h2>' + esc(business.name) + '</h2></div>' +
        '<div class="detail-grid"><div><span>Industry</span><strong>' + esc(business.industry) + '</strong></div><div><span>Trading week</span><strong>' + business.week + '</strong></div><div><span>Products</span><strong>' + business.products.length + '</strong></div><div><span>Employees</span><strong>' + business.employees.length + '</strong></div><div><span>Locations</span><strong>' + (business.expansions + 1) + '</strong></div><div><span>Units sold</span><strong>' + units.toLocaleString('en-GB') + '</strong></div><div><span>Reputation</span><strong>' + business.reputation.toFixed(1) + ' / 100</strong></div></div>' +
        '<div class="description-block"><span>What your company does</span><p>' + esc(business.description) + '</p></div></section>' +
        expansionPanel() +
        '<section class="content-panel danger-panel"><h2>Business controls</h2><p class="muted">Starting a new business permanently replaces this save in this browser.</p><button class="danger-button" data-action="reset">Reset and start a new business</button></section>');
}
function expansionPanel() {
    const cost = expansionCost();
    const shortfall = cost - business.money;
    return `<section class="content-panel">
        <p class="eyebrow">EXPANSION</p><h2>Open another location</h2>
        <p class="muted">Each new location adds 12% of your base demand to every active product.
        Your current bonus is +${business.expansions * 12}%.</p>
        <button data-action="expand" ${shortfall > 0 ? 'disabled' : ''}>Open location ${business.expansions + 2} for ${cash(cost)}</button>
        ${shortfall > 0 ? '<p class="muted">You need another ' + cash(shortfall) + ' to expand.</p>' : ''}
    </section>`;
}
function productForm() {
    if (!business) return companySetup();
    page = 'products'; activeNav(page);
    setPage(header('PRODUCT DEVELOPMENT', 'Create your product') +
        '<section class="setup-panel"><p class="eyebrow">PRODUCT DESIGN</p><h2>What are you creating?</h2><p class="setup-description">Development cost is paid once. Production cost is paid for every unit sold.</p>' +
        '<label for="productName">Product name</label><input id="productName" maxlength="50" placeholder="e.g. Nova One">' +
        '<label for="productCategory">Product category</label><select id="productCategory"><option value="">Choose a category</option><option>Electronics</option><option>Clothing</option><option>Food &amp; Drink</option><option>Software</option><option>Accessories</option><option>Services</option><option>Other</option></select>' +
        '<label for="productDescription">Product description</label><textarea id="productDescription" maxlength="240" placeholder="What does your product do?"></textarea>' +
        '<div class="form-grid"><div><label for="developmentCost">Development budget</label><input id="developmentCost" type="number" min="100" max="' + Math.max(0, business.money) + '" step="50" value="5000"></div><div><label for="unitCost">Production cost per unit</label><input id="unitCost" type="number" min="0.01" step="0.01" value="20"></div><div><label for="sellingPrice">Selling price</label><input id="sellingPrice" type="number" min="0.01" step="0.01" value="49"></div></div>' +
        '<p class="muted">Selling below your production cost means every sale loses money.</p><button data-action="launch-product">Launch product ↗</button><button class="secondary-button" data-action="cancel-product">Cancel</button><p id="errorMessage" class="form-error" aria-live="polite"></p></section>');
}
function productsPage() {
    if (!business) return companySetup();
    page = 'products'; activeNav(page);
    const cards = business.products.length ? business.products.map(function (p) {
        return '<article class="item-card"><div class="item-card-heading"><div><span class="number">' + esc(p.category) + '</span><h3>' + esc(p.name) + '</h3></div><span class="status ' + (p.active ? 'status-live' : 'status-paused') + '">' + (p.active ? 'On sale' : 'Paused') + '</span></div>' +
            '<p class="muted">' + esc(p.description) + '</p><div class="detail-grid compact-grid"><div><span>Selling price</span><strong>' + cash(p.price) + '</strong></div><div><span>Unit cost</span><strong>' + cash(p.unitCost) + '</strong></div><div><span>Units sold</span><strong>' + p.unitsSold.toLocaleString('en-GB') + '</strong></div><div><span>Sales revenue</span><strong>' + cash(p.revenue) + '</strong></div></div>' +
            '<div class="button-row"><button class="secondary-button" data-action="edit-price" data-id="' + esc(p.id) + '">Change price</button><button class="secondary-button" data-action="toggle-product" data-id="' + esc(p.id) + '">' + (p.active ? 'Pause sales' : 'Resume sales') + '</button></div></article>';
    }).join('') : '<div class="empty-state"><h3>No products yet</h3><p>Create your first product to start trading.</p></div>';
    setPage(header('PRODUCT PORTFOLIO', 'Products') + '<div class="section-heading page-intro"><div><p class="eyebrow">YOUR RANGE</p><h2>Manage your products</h2></div><button data-action="new-product">Develop a product ↗</button></div><div class="item-grid">' + cards + '</div>');
}
function marketingPage() {
    if (!business) return companySetup();
    page = 'marketing'; activeNav(page);
    const campaigns = business.campaigns.length ? business.campaigns.slice().reverse().map(function (c) {
        return '<article class="item-card"><div class="item-card-heading"><div><span class="number">' + esc(c.channel) + '</span><h3>' + esc(c.name) + '</h3></div><span class="status ' + (c.weeksRemaining ? 'status-live' : 'status-paused') + '">' + (c.weeksRemaining ? c.weeksRemaining + ' weeks left' : 'Completed') + '</span></div><div class="detail-grid compact-grid"><div><span>Budget spent</span><strong>' + cash(c.budget) + '</strong></div><div><span>Demand boost</span><strong>+' + c.boost.toFixed(1) + '</strong></div></div></article>';
    }).join('') : '<div class="empty-state"><h3>No campaigns yet</h3><p>Launch a campaign to increase customer demand.</p></div>';
    setPage(header('CUSTOMER GROWTH', 'Marketing') + '<section class="setup-panel"><p class="eyebrow">NEW CAMPAIGN</p><h2>Reach more customers</h2><p class="setup-description">Campaigns run for four weeks and increase potential sales every week.</p>' +
        '<label for="campaignName">Campaign name</label><input id="campaignName" maxlength="50" placeholder="e.g. Summer launch"><label for="campaignChannel">Marketing channel</label><select id="campaignChannel"><option>Social media</option><option>Search advertising</option><option>Influencer promotion</option><option>Local promotion</option></select>' +
        '<label for="campaignBudget">Campaign budget</label><input id="campaignBudget" type="number" min="100" max="' + Math.max(0, business.money) + '" step="50" value="1000"><button data-action="launch-campaign">Launch campaign ↗</button><p id="errorMessage" class="form-error" aria-live="polite"></p></section>' +
        '<section class="lower-section"><div class="section-heading"><p class="eyebrow">CAMPAIGN HISTORY</p><h2>Your campaigns</h2></div><div class="item-grid">' + campaigns + '</div></section>');
}
function salaryFor(role) { return ({ Sales: 450, Marketing: 500, Operations: 400, 'Product development': 550 })[role] || 400; }
function employeesPage() {
    if (!business) return companySetup();
    page = 'employees'; activeNav(page);
    const payroll = business.employees.reduce(function (n, e) { return n + e.salary; }, 0);
    const cards = business.employees.length ? business.employees.map(function (e) {
        return '<article class="item-card"><div class="item-card-heading"><div><span class="number">' + esc(e.role) + '</span><h3>' + esc(e.name) + '</h3></div><span class="status status-live">Employed</span></div><div class="detail-grid compact-grid"><div><span>Weekly salary</span><strong>' + cash(e.salary) + '</strong></div><div><span>Annual salary</span><strong>' + cash(e.salary * 52) + '</strong></div></div><button class="danger-button" data-action="fire" data-id="' + esc(e.id) + '">Remove employee</button></article>';
    }).join('') : '<div class="empty-state"><h3>Your team is empty</h3><p>Hire people to improve sales, marketing and operations.</p></div>';
    setPage(header('YOUR TEAM', 'Employees') + '<section class="stats"><div class="stat-card"><span>TEAM SIZE</span><h3>' + business.employees.length + '</h3><small>Current employees</small></div><div class="stat-card"><span>WEEKLY PAYROLL</span><h3>' + cash(payroll) + '</h3><small>Paid every week</small></div><div class="stat-card"><span>ANNUAL PAYROLL</span><h3>' + cash(payroll * 52) + '</h3><small>Estimated yearly wages</small></div><div class="stat-card"><span>AVAILABLE CAPITAL</span><h3>' + cash(business.money) + '</h3><small>Cash available</small></div></section>' +
        '<section class="setup-panel"><p class="eyebrow">RECRUITMENT</p><h2>Hire a team member</h2><p class="setup-description">Sales staff increase demand, operations staff reduce production costs and marketing staff improve campaign reach. Wages are paid each week.</p>' +
        '<label for="employeeName">Employee name</label><input id="employeeName" maxlength="40" placeholder="e.g. Alex Morgan"><label for="employeeRole">Role</label><select id="employeeRole"><option>Sales</option><option>Marketing</option><option>Operations</option><option>Product development</option></select><label for="employeeSalary">Weekly salary</label><input id="employeeSalary" type="number" min="100" max="10000" step="25" value="450"><button data-action="hire">Hire employee ↗</button><p id="errorMessage" class="form-error" aria-live="polite"></p></section>' +
        '<section class="lower-section"><div class="section-heading"><p class="eyebrow">CURRENT TEAM</p><h2>Your employees</h2></div><div class="item-grid">' + cards + '</div></section>');
}
function financesPage() {
    if (!business) return companySetup();
    page = 'finances'; activeNav(page);
    const profit = business.finances.revenue - business.finances.expenses;
    const ledger = business.finances.transactions.length ? business.finances.transactions.map(transactionRow).join('') : '<div class="empty-state"><h3>No transactions yet</h3><p>Sales and running costs appear here as you play.</p></div>';
    setPage(header('CASH FLOW & PERFORMANCE', 'Finances') + '<section class="stats"><div class="stat-card"><span>CASH BALANCE</span><h3>' + cash(business.money) + '</h3><small>Available funds</small></div><div class="stat-card"><span>TOTAL REVENUE</span><h3>' + cash(business.finances.revenue) + '</h3><small>Money earned from sales</small></div><div class="stat-card"><span>TOTAL EXPENSES</span><h3>' + cash(business.finances.expenses) + '</h3><small>Development, marketing, wages and production</small></div><div class="stat-card"><span>NET PROFIT</span><h3 class="' + (profit >= 0 ? 'positive' : 'negative') + '">' + cash(profit) + '</h3><small>Revenue minus expenses</small></div></section>' +
        '<section class="content-panel finance-panel"><div class="section-heading"><p class="eyebrow">ACCOUNT ACTIVITY</p><h2>Transaction history</h2></div><div class="transaction-list">' + ledger + '</div><p class="muted">Starting capital is owner funding, not sales revenue.</p><button class="secondary-button" data-action="export">Export transactions (CSV)</button></section>');
}

function competitionPage() {
    if (!business) return companySetup();
    page = 'competition'; activeNav(page);
    const units = business.products.reduce(function (n, p) { return n + p.unitsSold; }, 0);
    const playerScore = business.finances.revenue + units * 20 + business.reputation * 100;
    const rivals = business.competitors.map(function (r) {
        return { name: r.name, revenue: r.revenue, unitsSold: r.unitsSold, reputation: r.reputation, score: r.revenue + r.unitsSold * 20 + r.reputation * 100, player: false };
    });
    const rankings = rivals.concat([{ name: business.name, revenue: business.finances.revenue, unitsSold: units, reputation: business.reputation, score: playerScore, player: true }]).sort(function (a, b) { return b.score - a.score; });
    const position = rankings.findIndex(function (r) { return r.player; }) + 1;
    const cards = rankings.map(function (r, i) {
        return '<article class="item-card ' + (r.player ? 'player-card' : '') + '"><div class="item-card-heading"><div><span class="number">' + (r.player ? 'YOUR COMPANY' : 'RIVAL BUSINESS') + '</span><h3>' + esc(r.name) + '</h3></div><span class="status ' + (r.player ? 'status-live' : 'status-paused') + '">#' + (i + 1) + '</span></div><div class="detail-grid compact-grid"><div><span>Sales revenue</span><strong>' + cash(r.revenue) + '</strong></div><div><span>Units sold</span><strong>' + r.unitsSold.toLocaleString('en-GB') + '</strong></div><div><span>Reputation</span><strong>' + r.reputation.toFixed(1) + ' / 100</strong></div></div></article>';
    }).join('');
    setPage(header('MARKET POSITION', 'Competition') + '<section class="content-panel"><p class="eyebrow">INDUSTRY RANKING</p><h2>You are currently #' + position + ' of ' + rankings.length + '</h2><p class="muted">Rivals make simulated weekly sales too. Your ranking is based on lifetime revenue, units sold and reputation. Stronger rivals put pressure on customer demand.</p></section><section class="lower-section"><div class="section-heading"><p class="eyebrow">THE MARKET</p><h2>Businesses in ' + esc(business.industry) + '</h2></div><div class="item-grid">' + cards + '</div></section>');
}

function show(which) {
    page = NAV.includes(which) ? which : 'dashboard';
    if (!business && page !== 'dashboard') return companySetup();
    if (page === 'dashboard') dashboard();
    else if (page === 'business') companyPage();
    else if (page === 'products') productsPage();
    else if (page === 'marketing') marketingPage();
    else if (page === 'competition') competitionPage();
    else if (page === 'employees') employeesPage();
    else if (page === 'finances') financesPage();
}
function transaction(description, amount) {
    amount = round(amount);
    business.money = round(business.money + amount);
    if (amount >= 0) business.finances.revenue = round(business.finances.revenue + amount);
    else business.finances.expenses = round(business.finances.expenses + Math.abs(amount));
    business.finances.transactions.unshift({ date: 'Week ' + business.week, description: description, amount: amount });
    business.finances.transactions = business.finances.transactions.slice(0, 100);
}
function createBusiness() {
    const name = document.getElementById('companyName').value.trim();
    const industry = document.getElementById('industry').value;
    const description = document.getElementById('description').value.trim();
    if (!name || !industry || !description) return error('Please complete all fields.');
    business = migrate({ name: name, industry: industry, description: description, money: STARTING_CAPITAL, products: [], reputation: 0, employees: [], campaigns: [], week: 1, finances: { revenue: 0, expenses: 0, transactions: [{ date: 'Week 1', description: 'Starting owner capital', amount: STARTING_CAPITAL }] } });
    save(); productForm();
}
function launchProduct() {
    const name = document.getElementById('productName').value.trim();
    const category = document.getElementById('productCategory').value;
    const description = document.getElementById('productDescription').value.trim();
    const development = Number(document.getElementById('developmentCost').value);
    const unitCost = Number(document.getElementById('unitCost').value);
    const price = Number(document.getElementById('sellingPrice').value);
    if (!name || !category || !description) return error('Please complete all product details.');
    if (!Number.isFinite(development) || development < 100 || development > business.money) return error('Your development budget must be between £100 and ' + cash(business.money) + '.');
    if (!validPrice(unitCost)) return error('Enter a unit cost from £0.01 to £1,000,000 with at most two decimal places.');
    if (!validPrice(price)) return error('Enter a selling price from £0.01 to £1,000,000 with at most two decimal places.');
    transaction('Product development: ' + name, -development);
    business.products.push({ id: 'p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: name, category: category, description: description, developmentCost: round(development), unitCost: round(unitCost), price: round(price), unitsSold: 0, revenue: 0, active: true });
    save(); productsPage(); notice(name + ' is now on sale. Advance a week to start generating sales.');
}
function launchCampaign() {
    const name = document.getElementById('campaignName').value.trim();
    const channel = document.getElementById('campaignChannel').value;
    const budget = Number(document.getElementById('campaignBudget').value);
    if (!name) return error('Give your campaign a name.');
    if (!Number.isFinite(budget) || budget < 100 || budget > business.money) return error('Your budget must be between £100 and ' + cash(business.money) + '.');
    const factor = { 'Social media': 1, 'Search advertising': 1.1, 'Influencer promotion': 1.25, 'Local promotion': 0.8 }[channel] || 1;
    const marketers = business.employees.filter(function (e) { return e.role === 'Marketing'; }).length;
    const boost = Math.min(12, budget / 1500 * factor * (1 + marketers * 0.1));
    transaction('Marketing: ' + name, -budget);
    business.campaigns.push({ id: 'c-' + Date.now(), name: name, channel: channel, budget: round(budget), boost: boost, weeksRemaining: 4 });
    save(); marketingPage(); notice(name + ' launched. It will run for four weeks.');
}
function hire() {
    const name = document.getElementById('employeeName').value.trim();
    const role = document.getElementById('employeeRole').value;
    const salary = Number(document.getElementById('employeeSalary').value);
    if (!name) return error('Enter an employee name.');
    if (!Number.isFinite(salary) || salary < 100 || salary > 10000) return error('Weekly salary must be between £100 and £10,000.');
    business.employees.push({ id: 'e-' + Date.now(), name: name, role: role, salary: round(salary) });
    save(); employeesPage(); notice(name + ' has joined your team. Their wages are paid each week.');
}
function validPrice(price) {
    return Number.isFinite(price) && price >= 0.01 && price <= 1000000 && round(price) === price;
}
function tradeRivals(playerSales) {
    const pressure = Math.min(0.35, playerSales / 300);
    for (const rival of business.competitors) {
        const units = Math.floor((11 + rival.reputation / 4 + Math.random() * 12) * (1 - pressure));
        rival.unitsSold += units;
        rival.revenue = round(rival.revenue + units * rival.averagePrice);
        rival.reputation = round(Math.min(100, rival.reputation + units * 0.035));
    }
}
function advance() {
    if (!business) return companySetup();
    let sold = 0, revenue = 0, costs = 0;
    const boost = business.campaigns.reduce(function (sum, c) { return sum + (c.weeksRemaining > 0 ? c.boost : 0); }, 0);
    const salesStaff = business.employees.filter(function (e) { return e.role === 'Sales'; }).length;
    const ops = business.employees.filter(function (e) { return e.role === 'Operations'; }).length;
    const development = business.employees.filter(function (e) { return e.role === 'Product development'; }).length;
    const rivalRep = business.competitors.reduce((sum, r) => sum + r.reputation, 0) / business.competitors.length;
    const demandMultiplier = (1 + Math.min(0.5, development * 0.08)) *
        (1 + business.expansions * 0.12) * (1 - rivalRep / 400);
    const costMultiplier = Math.max(0.75, 1 - ops * 0.05);
    business.products.filter(function (p) { return p.active; }).forEach(function (p) {
        const reference = 35 + Math.min(35, Math.sqrt(p.developmentCost) / 5);
        const priceFactor = 2 / (1 + Math.pow(p.price / reference, 2.4));
        const demand = (15 + Math.random() * 8 + business.reputation / 4 + boost + salesStaff * 8) * demandMultiplier * priceFactor;
        const units = Math.max(0, Math.floor(demand));
        if (!units) return;
        const income = round(units * p.price);
        const production = round(units * p.unitCost * costMultiplier);
        p.unitsSold += units; p.revenue = round(p.revenue + income);
        transaction(p.name + ': ' + units + ' units sold', income);
        transaction(p.name + ': production costs', -production);
        sold += units; revenue += income; costs += production;
    });
    const payroll = business.employees.reduce(function (sum, e) { return sum + e.salary; }, 0);
    if (payroll > 0) transaction('Weekly employee wages', -payroll);
    business.campaigns.forEach(function (c) { if (c.weeksRemaining > 0) c.weeksRemaining -= 1; });
    if (sold > 0) business.reputation = Math.min(100, business.reputation + Math.min(2, sold * 0.08));
    tradeRivals(sold);
    business.week += 1;
    save(); dashboard();
    notice('Week complete: ' + sold + ' units sold, ' + cash(revenue) + ' revenue and ' + cash(costs + payroll) + ' production and wage costs.');
}
function expand() {
    const cost = expansionCost();
    if (business.money < cost) return notice('You need ' + cash(cost) + ' to expand. Keep trading to build your cash reserves.', 'error');
    if (!window.confirm('Spend ' + cash(cost) + ' to open location ' + (business.expansions + 2) + '?')) return;
    transaction('Business expansion: new location', -cost);
    business.expansions += 1;
    save(); companyPage();
    notice('Expansion complete. Your business now has ' + (business.expansions + 1) + ' locations and 12% more sales demand per expansion.');
}
function toggleProduct(id) {
    const p = business.products.find(function (item) { return item.id === id; });
    if (!p) return;
    p.active = !p.active; save(); productsPage();
    notice(p.name + (p.active ? ' is back on sale.' : ' has been paused.'));
}
function editPrice(id) {
    const p = business.products.find(function (item) { return item.id === id; });
    if (!p) return;
    const answer = window.prompt('New selling price for ' + p.name + ' (current: ' + cash(p.price) + ')', String(p.price));
    if (answer === null) return;
    const price = Number(answer);
    if (!validPrice(price)) return notice('Enter a price from £0.01 to £1,000,000 with at most two decimal places.', 'error');
    p.price = round(price); save(); productsPage(); notice(p.name + '\'s selling price has been updated.');
}
function fireEmployee(id) {
    const e = business.employees.find(function (item) { return item.id === id; });
    if (!e || !window.confirm('Remove ' + e.name + ' from your team?')) return;
    business.employees = business.employees.filter(function (item) { return item.id !== id; });
    save(); employeesPage(); notice(e.name + ' has left the company.');
}
function resetGame() {
    if (!window.confirm('Reset this business and permanently delete its saved progress?')) return;
    business = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { console.warn(e); }
    landing(); notice('Your save has been reset. Start a new business when ready.');
}
function exportFinances() {
    const rows = [['Week', 'Description', 'Amount']];
    business.finances.transactions.slice().reverse().forEach(function (t) { rows.push([t.date, t.description, t.amount]); });
    const csv = rows.map(function (row) { return row.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = business.name.replace(/[^a-z0-9-_]/gi, '-').toLowerCase() + '-transactions.csv';
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
function action(event) {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const id = el.dataset.id;
    switch (el.dataset.action) {
        case 'create': companySetup(); break;
        case 'save-company': createBusiness(); break;
        case 'new-product': productForm(); break;
        case 'cancel-product': productsPage(); break;
        case 'launch-product': launchProduct(); break;
        case 'launch-campaign': launchCampaign(); break;
        case 'hire': hire(); break;
        case 'advance': advance(); break;
        case 'expand': expand(); break;
        case 'toggle-product': toggleProduct(id); break;
        case 'edit-price': editPrice(id); break;
        case 'fire': fireEmployee(id); break;
        case 'reset': resetGame(); break;
        case 'export': exportFinances(); break;
    }
}
MAIN.addEventListener('click', action);
document.querySelector('.sidebar nav').addEventListener('click', function (event) {
    const link = event.target.closest('a[data-page]');
    if (!link) return;
    event.preventDefault();
    const next = link.dataset.page;
    if (!business && next !== 'dashboard') { companySetup(); notice('Create your business before opening this section.', 'error'); return; }
    show(next);
});
MAIN.addEventListener('change', function (event) {
    if (event.target && event.target.id === 'employeeRole') {
        const salary = document.getElementById('employeeSalary');
        if (salary) salary.value = salaryFor(event.target.value);
    }
});
if (business) dashboard(); else landing();
