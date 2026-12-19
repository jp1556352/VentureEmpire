'use strict';

// The same rules run in the browser and in the dependency-free test suite.
const Simulation = (() => {
    const STARTING_CAPITAL = 50000;
    const LEDGER_LIMIT = 1000;
    const salaries = { Sales: 450, Marketing: 500, Operations: 400, 'Product development': 550 };
    const channels = { 'Social media': 1, 'Search advertising': 1.1, 'Influencer promotion': 1.25, 'Local promotion': 0.8 };
    const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
    const clamp = (n, max) => Math.max(0, Math.min(max, n));
    const number = (n, fallback = 0) => n != null && Number.isFinite(Number(n)) ? Number(n) : fallback;
    const count = n => Math.max(0, Math.floor(number(n)));
    const list = a => Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : [];
    const text = (s, fallback = '') => String(s || fallback);
    const validAmount = (n, min = 0.01, max = 1000000) =>
        Number.isFinite(n) && n >= min && n <= max && round(n) === n;
    const id = prefix => prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);

    function rivals(industry, saved) {
        const firms = [
            ['rival-northstar', 'Northstar Group', 34, 32],
            ['rival-brightline', 'Brightline Industries', 27, 26],
            ['rival-apex', 'Apex Works', 41, 39]
        ];
        return firms.map(([id, name, rating, price]) => {
            const r = saved.find(item => item.id === id) || {};
            return {
                id, name, industry,
                reputation: clamp(number(r.reputation, rating), 100),
                averagePrice: Math.max(0.01, round(number(r.averagePrice, price))),
                unitsSold: count(r.unitsSold), revenue: round(Math.max(0, number(r.revenue))),
                lastSold: count(r.lastSold)
            };
        });
    }

    function migrate(data) {
        if (!data || !Array.isArray(data.products)) return null;
        const industry = text(data.industry, 'Other Services');
        const products = list(data.products).map((p, i) => {
            const price = Math.max(0.01, round(number(p.price, 1)));
            return {
                id: text(p.id, 'p-' + i), name: text(p.name, 'Unnamed product'),
                category: text(p.category, 'Other'), description: text(p.description),
                developmentCost: Math.max(0, round(number(p.developmentCost))),
                unitCost: Math.max(0.01, round(number(p.unitCost, price * 0.4))),
                price, unitsSold: count(p.unitsSold), lastSold: count(p.lastSold),
                revenue: round(number(p.revenue)), active: p.active !== false
            };
        });
        // The original game already deducted development spending from cash.
        // Rebuild the missing history once, without replaying those payments.
        const legacy = !data.finances;
        const f = data.finances || {};
        const transactions = legacy ? [
            ...products.slice().reverse().map(p => ({
                date: 'Week 1', description: 'Product development: ' + p.name, amount: -p.developmentCost
            })),
            { date: 'Week 1', description: 'Starting owner capital', amount: STARTING_CAPITAL }
        ] : list(f.transactions).map(t => ({
            date: text(t.date), description: text(t.description, 'Transaction'), amount: round(number(t.amount))
        }));
        const last = data.lastWeek;
        return {
            name: text(data.name, 'My Business'), industry, description: text(data.description),
            money: round(number(data.money, STARTING_CAPITAL)),
            reputation: clamp(number(data.reputation), 100), week: Math.max(1, count(data.week)),
            expansions: count(data.expansions), competitors: rivals(industry, list(data.competitors)),
            products,
            employees: list(data.employees).map((e, i) => ({
                id: text(e.id, 'e-' + i), name: text(e.name, 'Team member'), role: text(e.role, 'Operations'),
                salary: round(Math.max(0, number(e.salary, 400)))
            })),
            campaigns: list(data.campaigns).map((c, i) => ({
                id: text(c.id, 'c-' + i), name: text(c.name, 'Campaign'), channel: text(c.channel, 'Social media'),
                budget: round(number(c.budget)), boost: Math.max(0, number(c.boost)),
                weeksRemaining: Math.min(4, count(c.weeksRemaining))
            })),
            finances: {
                revenue: round(number(f.revenue)),
                expenses: legacy ? round(products.reduce((sum, p) => sum + p.developmentCost, 0)) : round(number(f.expenses)),
                transactions: transactions.slice(0, LEDGER_LIMIT),
                trimmed: Boolean(f.trimmed || transactions.length > LEDGER_LIMIT ||
                    (transactions.length === 100 && f.trimmed === undefined))
            },
            lastWeek: last && count(last.week) ? {
                week: count(last.week), sold: count(last.sold), revenue: round(number(last.revenue)),
                production: round(number(last.production)), wages: round(number(last.wages)),
                reputationChange: round(number(last.reputationChange))
            } : null
        };
    }

    function transaction(game, description, amount) {
        const f = game.finances;
        amount = round(amount);
        game.money = round(game.money + amount);
        if (amount > 0) f.revenue = round(f.revenue + amount);
        else f.expenses = round(f.expenses - amount);
        f.transactions.unshift({ date: 'Week ' + game.week, description, amount });
        if (f.transactions.length > LEDGER_LIMIT) {
            f.transactions.length = LEDGER_LIMIT;
            f.trimmed = true;
        }
    }

    function valueOfCompany(game) {
        const assets = game.products.reduce((sum, p) => sum + p.developmentCost * 0.5, 0);
        const profit = game.finances.revenue - game.finances.expenses;
        return round(Math.max(0, game.money + assets + game.expansions * 6000 +
            Math.max(0, profit) * 0.5 + game.reputation * 200));
    }

    function launch(game, product) {
        if (!product.name || !product.description || !product.category ||
            !validAmount(product.developmentCost, 100, game.money) ||
            !validAmount(product.unitCost) || !validAmount(product.price)) return false;
        transaction(game, 'Product development: ' + product.name, -product.developmentCost);
        game.products.push({ ...product, id: id('p'), unitsSold: 0, lastSold: 0, revenue: 0, active: true });
        return true;
    }

    function campaignBoost(budget, channel) {
        return round(Math.min(50, Math.sqrt(budget / 1000) * 11 * channels[channel]));
    }

    function campaign(game, name, channel, budget) {
        if (!name || !Object.hasOwn(channels, channel) || !validAmount(budget, 100, game.money)) return false;
        transaction(game, 'Marketing: ' + name, -budget);
        game.campaigns.push({ id: id('c'), name, channel, budget, boost: campaignBoost(budget, channel), weeksRemaining: 4 });
        return true;
    }

    function hire(game, name, role, salary) {
        if (!name || !Object.hasOwn(salaries, role) || !validAmount(salary, 100, 10000)) return false;
        game.employees.push({ id: id('e'), name, role, salary });
        return true;
    }
    const payroll = game => round(game.employees.reduce((total, e) => total + e.salary, 0));
    const expansionCost = game => 12000 + game.expansions * 8000;

    function expand(game) {
        const cost = expansionCost(game);
        if (game.money < cost) return false;
        transaction(game, 'Business expansion: new location', -cost);
        game.expansions++;
        return true;
    }

    function referencePrice(budget) {
        return round(35 + Math.min(35, Math.sqrt(budget) / 5));
    }

    function tradeRivals(game, playerSales, random) {
        const pressure = Math.min(0.35, playerSales / 300);
        for (const rival of game.competitors) {
            const units = Math.floor((11 + rival.reputation / 4 + random() * 12) * (1 - pressure));
            rival.lastSold = units;
            rival.unitsSold += units;
            rival.revenue = round(rival.revenue + units * rival.averagePrice);
            rival.reputation = round(Math.min(100, rival.reputation + units * 0.035));
        }
    }

    function rankings(game) {
        const player = {
            name: game.name, revenue: game.finances.revenue, reputation: game.reputation,
            unitsSold: game.products.reduce((sum, p) => sum + p.unitsSold, 0),
            lastSold: game.lastWeek?.sold || 0, player: true
        };
        return [player, ...game.competitors]
            .map(r => ({ ...r, score: round(r.revenue + r.unitsSold * 20 + r.reputation * 100) }))
            .sort((a, b) => b.score - a.score);
    }

    function advance(game, random = Math.random) {
        const week = { week: game.week, sold: 0, revenue: 0, production: 0, wages: payroll(game) };
        const staff = role => game.employees.filter(e => e.role === role).length;
        const costFactor = Math.max(0.75, 1 - staff('Operations') * 0.05);
        const development = 1 + Math.min(0.5, staff('Product development') * 0.08);
        const marketing = 1 + Math.min(1, staff('Marketing') * 0.2);
        const campaignDemand = game.campaigns.reduce((sum, c) => sum + (c.weeksRemaining ? c.boost : 0), 0);
        const rivalRep = game.competitors.reduce((sum, r) => sum + r.reputation, 0) / game.competitors.length;
        const reach = (1 + game.expansions * 0.12) * (1 - rivalRep / 400) * development;

        // Products share an audience. Additional choices attract some extra
        // customers, but a single campaign or salesperson is counted only once.
        const active = game.products.filter(p => p.active);
        const variety = 1 + 0.8 * (1 - 1 / Math.max(1, active.length));
        const customers = (15 + random() * 8 + game.reputation / 4) * variety +
            campaignDemand * marketing + staff('Sales') * 10;
        const perProduct = reach * customers / Math.max(1, active.length);
        let carry = 0;
        for (const p of game.products) {
            p.lastSold = 0;
            if (!p.active) continue;
            const ratio = p.price / referencePrice(p.developmentCost);
            const demand = perProduct * 2 / (1 + Math.pow(ratio, 2.4));
            // A fractional order from another product must never turn an
            // unaffordable listing into an accidental windfall.
            if (ratio > 10) continue;
            const units = Math.floor(demand + carry);
            carry += demand - units;
            if (!units) continue;
            const income = round(units * p.price);
            const production = round(units * p.unitCost * costFactor);
            p.lastSold = units;
            p.unitsSold += units;
            p.revenue = round(p.revenue + income);
            transaction(game, p.name + ': ' + units + (units === 1 ? ' unit sold' : ' units sold'), income);
            transaction(game, p.name + ': production costs', -production);
            week.sold += units;
            week.revenue = round(week.revenue + income);
            week.production = round(week.production + production);
        }
        if (week.wages) transaction(game, 'Weekly employee wages', -week.wages);
        for (const c of game.campaigns) if (c.weeksRemaining > 0) c.weeksRemaining--;
        const previous = game.reputation;
        game.reputation = round(Math.min(100, previous + Math.min(2, week.sold * 0.08)));
        week.reputationChange = round(game.reputation - previous);
        tradeRivals(game, week.sold, random);
        game.lastWeek = week;
        game.week++;
        return week;
    }

    function exportCSV(game) {
        const quote = value => {
            const s = String(value);
            const safe = /^\s*[=+@-]/.test(s) ? "'" + s : s;
            return '"' + safe.replace(/"/g, '""') + '"';
        };
        const rows = game.finances.transactions.slice().reverse().map(t =>
            [quote(t.date), quote(t.description), t.amount.toFixed(2)].join(','));
        return ['Week,Description,Amount', ...rows].join('\r\n');
    }

    return {
        STARTING_CAPITAL, LEDGER_LIMIT, salaries, channels, round, validAmount, migrate, valueOfCompany,
        launch, campaign, campaignBoost, hire, payroll, expand, expansionCost, referencePrice, advance,
        rankings, exportCSV
    };
})();

if (typeof module !== 'undefined') module.exports = Simulation;
