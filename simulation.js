'use strict';

// The same rules run in the browser and in the dependency-free test suite.
const Simulation = (() => {
    const STARTING_CAPITAL = 50000;
    const LEDGER_LIMIT = 1000;
    const HISTORY_LIMIT = 104;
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

    const sectors = {
        'Technology': { scale: 1, perk: 'Research costs 20% less.' },
        'Fashion & Clothing': { scale: 0.9, perk: 'Seasonal releases lift demand by 40% every fourth week.' },
        'Food & Drink': { scale: 0.25, perk: 'Low prices and high volume. Bulk production saves 20%.' },
        'Automotive': { scale: 15, perk: 'High prices and fewer orders. Growth comes from larger margins.' },
        'Entertainment': { scale: 0.75, perk: 'Campaigns reach 50% more customers.' },
        'Health & Fitness': { scale: 1.2, perk: 'Earn 25% more reputation per unit, up to two points per week.' },
        'Retail': { scale: 0.65, perk: 'Start with 250 extra warehouse spaces.' },
        'Other Services': { scale: 1.5, perk: 'Staff are 25% more effective.' }
    };
    const sector = game => Object.hasOwn(sectors, game.industry) ? sectors[game.industry] : sectors['Other Services'];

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
                averagePrice: Math.max(0.01, round(number(r.averagePrice, price * sector({industry}).scale))),
                unitsSold: count(r.unitsSold), revenue: round(Math.max(0, number(r.revenue))),
                lines: Math.max(1, count(r.lines)), move: text(r.move, 'Standard pricing'),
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
                tier: Math.min(upgrades.length, count(p.tier)), research: count(p.research),
                priceScale: clamp(number(p.priceScale, 1), 15) || 1,
                stock: count(p.stock), stockValue: count(p.stock) ? Math.max(0, round(number(p.stockValue))) : 0,
                stockOnly: Boolean(p.stockOnly), missed: count(p.missed),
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
        const week = Math.max(1, count(data.week));
        const history = list(data.history).slice(-HISTORY_LIMIT).map(h => ({
            week: count(h.week), revenue: number(h.revenue), expenses: number(h.expenses),
            profit: number(h.profit), cash: number(h.cash), share: clamp(number(h.share), 100)
        }));
        const unreported = transactions.reduce((sum, t) =>
            t.date === 'Week ' + week && t.amount < 0 ? sum - t.amount : sum, 0);
        return {
            awards: Object.fromEntries(milestones.filter(m => count(data.awards?.[m.id])).map(m => [m.id, count(data.awards[m.id])])),
            name: text(data.name, 'My Business'), industry, description: text(data.description),
            money: round(number(data.money, STARTING_CAPITAL)),
            reputation: clamp(number(data.reputation), 100), week, history,
            event: Object.hasOwn(events, data.event) ? data.event : 'normal',
            warehouses: count(data.warehouses),
            loan: data.loan && number(data.loan.balance) > 0 ? {
                balance: round(number(data.loan.balance)), weeksLeft: Math.max(1, count(data.loan.weeksLeft))
            } : null,
            deficitWeeks: Math.min(3, count(data.deficitWeeks)), bankrupt: Boolean(data.bankrupt),
            expansions: count(data.expansions), competitors: rivals(industry, list(data.competitors)),
            products,
            employees: list(data.employees).map((e, i) => ({
                id: text(e.id, 'e-' + i), name: text(e.name, 'Team member'), role: text(e.role, 'Operations'),
                skill: Math.min(3, count(e.skill)), level: Math.min(2, count(e.level)),
                morale: clamp(number(e.morale, 75), 100),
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
                weekExpenses: round(number(f.weekExpenses, unreported)),
                transactions: transactions.slice(0, LEDGER_LIMIT),
                trimmed: Boolean(f.trimmed || transactions.length > LEDGER_LIMIT ||
                    (transactions.length === 100 && f.trimmed === undefined))
            },
            lastWeek: last && count(last.week) ? {
                principal: number(last.principal), interest: number(last.interest),
                news: Array.isArray(last.news) ? last.news.map(x => text(x)) : [],
                week: count(last.week), missed: count(last.missed), sold: count(last.sold), revenue: round(number(last.revenue)),
                production: round(number(last.production)), wages: round(number(last.wages)),
                reputationChange: round(number(last.reputationChange))
            } : null
        };
    }

    function transaction(game, description, amount, cashOnly = false) {
        const f = game.finances;
        amount = round(amount);
        game.money = round(game.money + amount);
        if (!cashOnly) {
            if (amount > 0) f.revenue = round(f.revenue + amount);
            else recordCost(game, -amount);
        }
        f.transactions.unshift({ date: 'Week ' + game.week, description, amount });
        if (f.transactions.length > LEDGER_LIMIT) {
            f.transactions.length = LEDGER_LIMIT;
            f.trimmed = true;
        }
    }

    function recordCost(game, amount) {
        const f = game.finances;
        f.expenses = round(f.expenses + amount);
        f.weekExpenses = round(f.weekExpenses + amount);
    }

    // Store closed weeks separately from the rolling cash ledger. Chart points
    // survive even when a busy company runs past the transaction limit.
    function recordHistory(game, week) {
        const market = game.competitors.reduce((total, r) => total + r.lastSold, week.sold);
        const expenses = game.finances.weekExpenses;
        game.history.push({
            week: game.week, revenue: week.revenue, expenses,
            profit: round(week.revenue - expenses), cash: game.money,
            share: market ? round(100 * week.sold / market) : 0
        });
        if (game.history.length > HISTORY_LIMIT) game.history.shift();
        game.finances.weekExpenses = 0;
    }

    const capacity = game => 250 * (game.warehouses + (game.industry === 'Retail' ? 2 : 1));
    const stocked = game => game.products.reduce((sum, p) => sum + p.stock, 0);
    const inventory = game => round(game.products.reduce((sum, p) => sum + p.stockValue, 0));
    const warehousePrice = game => 2500 + game.warehouses * 1000;
    function growWarehouse(game) {
        if (game.bankrupt) return false;
        const cost = warehousePrice(game);
        if (cost > game.money) return false;
        transaction(game, 'Warehouse expansion', -cost);
        game.warehouses++;
        return true;
    }
    const events = {
        normal: { name: 'Steady market', description: 'Demand and supply are stable.' },
        viral: { name: 'Going viral', description: 'A popular review increases demand by 40%.', demand: 1.4 },
        shortage: { name: 'Supply shortage', description: 'Manufacturing and made-to-order costs rise 25%. Stored units keep their original cost.', cost: 1.25 },
        slowdown: { name: 'Economic slowdown', description: 'Customer demand falls by 25%.', demand: 0.75 },
        surplus: { name: 'Supplier sale', description: 'Production costs fall 20%. A good week to fill the warehouse.', cost: 0.8 },
        festival: { name: 'Local festival', description: 'Customer demand rises by 20%.', demand: 1.2 }
    };
    function nextEvent(game, random) {
        if (game.event !== 'normal' || random() >= 0.4) return 'normal';
        const options = Object.keys(events).slice(1);
        return options[Math.floor(random() * options.length)] || 'normal';
    }

    function productionFactor(game, p) {
        const ops = staffPower(game, 'Operations');
        return Math.max(0.75, 1 - ops * 0.05) * (p?.tier >= 1 ? 0.85 : 1) * (events[game.event].cost || 1);
    }
    const batchDiscount = game => game.industry === 'Food & Drink' ? 20 : 10;
    function batchCost(game, p, quantity) {
        return round(Math.max(0.01 * quantity, quantity * p.unitCost * productionFactor(game, p) * (1 - batchDiscount(game) / 100)));
    }
    function manufacture(game, p, quantity) {
        if (game.bankrupt) return false;
        if (!game.products.includes(p) || !Number.isSafeInteger(quantity) || quantity < 1 ||
            quantity + stocked(game) > capacity(game)) return false;
        const cost = batchCost(game, p, quantity);
        if (!validAmount(cost, 0.01, game.money)) return false;
        transaction(game, p.name + ': manufactured ' + quantity + ' units', -cost, true);
        p.stock += quantity;
        p.stockValue = round(p.stockValue + cost);
        return true;
    }
    // Stock is an asset until sold. Moving its weighted cost into expenses
    // must not deduct the cash a second time.
    function fulfil(game, p, units) {
        const held = Math.min(p.stock, units);
        const prepaid = held ? round(p.stockValue * held / p.stock) : 0;
        p.stock -= held;
        p.stockValue = round(p.stockValue - prepaid);
        recordCost(game, prepaid);
        const made = units - held;
        const cost = round(Math.max(0.01 * made, made * p.unitCost * productionFactor(game, p)));
        if (cost) transaction(game, p.name + ': production costs', -cost);
        return round(prepaid + cost);
    }

    const loanOffers = [
        { amount: 5000, weeks: 12 }, { amount: 15000, weeks: 24 }, { amount: 30000, weeks: 36 }
    ];
    function payment(loan) {
        if (!loan) return { principal: 0, interest: 0, total: 0 };
        const principal = round(loan.balance / loan.weeksLeft);
        const interest = round(loan.balance * 0.01);
        return { principal, interest, total: round(principal + interest) };
    }
    function borrow(game, offerIndex) {
        const offer = loanOffers[offerIndex];
        if (game.bankrupt || !Number.isInteger(offerIndex) || game.loan || !offer) return false;
        game.loan = { balance: offer.amount, weeksLeft: offer.weeks };
        transaction(game, 'Loan received', offer.amount, true);
        return true;
    }
    function payOff(game) {
        if (game.bankrupt || !game.loan || game.money < game.loan.balance) return false;
        transaction(game, 'Early loan repayment', -game.loan.balance, true);
        game.loan = null;
        return true;
    }
    function settleBank(game, week) {
        const due = payment(game.loan);
        week.interest = due.interest;
        week.principal = due.principal;
        if (game.loan) {
            transaction(game, 'Loan interest', -due.interest);
            transaction(game, 'Loan principal', -due.principal, true);
            game.loan.balance = round(game.loan.balance - due.principal);
            if (!--game.loan.weeksLeft) {
                game.loan = null;
                week.news.push('Loan repaid in full.');
            }
        }
        game.deficitWeeks = game.money < 0 ? game.deficitWeeks + 1 : 0;
        game.bankrupt = game.deficitWeeks >= 3;
    }

    function valueOfCompany(game) {
        const assets = game.products.reduce((sum, p) => sum + p.developmentCost * 0.5, 0);
        const profit = game.finances.revenue - game.finances.expenses;
        return round(Math.max(0, game.money - (game.loan?.balance || 0) + inventory(game) + assets + game.expansions * 6000 +
            Math.max(0, profit) * 0.5 + game.reputation * 200));
    }

    function launch(game, product) {
        if (game.bankrupt) return false;
        if (!product.name || !product.description || !product.category ||
            !validAmount(product.developmentCost, 100, game.money) ||
            !validAmount(product.unitCost) || !validAmount(product.price)) return false;
        transaction(game, 'Product development: ' + product.name, -product.developmentCost);
        game.products.push({ ...product, tier: 0, research: 0, priceScale: sector(game).scale, stock: 0, stockValue: 0, stockOnly: false, missed: 0,
            id: id('p'), unitsSold: 0, lastSold: 0, revenue: 0, active: true });
        return true;
    }

    function campaignBoost(budget, channel) {
        return round(Math.min(50, Math.sqrt(budget / 1000) * 11 * channels[channel]));
    }

    function campaign(game, name, channel, budget) {
        if (game.bankrupt) return false;
        if (!name || !Object.hasOwn(channels, channel) || !validAmount(budget, 100, game.money)) return false;
        transaction(game, 'Marketing: ' + name, -budget);
        game.campaigns.push({ id: id('c'), name, channel, budget, boost: campaignBoost(budget, channel), weeksRemaining: 4 });
        return true;
    }

    function hire(game, name, role, salary) {
        if (game.bankrupt) return false;
        if (!name || !Object.hasOwn(salaries, role) || !validAmount(salary, 100, 10000)) return false;
        game.employees.push({ id: id('e'), name, role, salary, skill: 0, level: 0, morale: 75 });
        return true;
    }
    const grades = ['Associate', 'Senior', 'Lead'];
    const trainingCost = e => 600 * (e.skill + 1);
    const payAfterPromotion = e => round(Math.max(e.salary * 1.2, salaries[e.role] || 400));
    function train(game, e) {
        if (game.bankrupt) return false;
        if (!game.employees.includes(e) || e.skill >= 3 || game.money < trainingCost(e)) return false;
        transaction(game, e.name + ': training', -trainingCost(e));
        e.skill++;
        e.morale = Math.min(100, e.morale + 12);
        return true;
    }
    function promote(game, e) {
        if (game.bankrupt) return false;
        if (!game.employees.includes(e) || e.level >= 2 || e.skill <= e.level) return false;
        e.level++;
        e.salary = payAfterPromotion(e);
        e.morale = Math.min(100, e.morale + 20);
        return true;
    }
    function performance(e) {
        return (1 + e.skill * 0.2 + e.level * 0.3) * (e.morale < 35 ? 0.7 : 1);
    }
    function staffPower(game, role) {
        const multiplier = game.industry === 'Other Services' ? 1.25 : 1;
        return multiplier * game.employees.reduce((sum, e) => sum + (e.role === role ? performance(e) : 0), 0);
    }
    function updateMorale(game, week, change) {
        game.employees = game.employees.filter(e => {
            const underpaid = e.salary < (salaries[e.role] || 400);
            const delta = (underpaid ? -9 : 1) + (game.money < 0 ? -8 : 0) + change;
            const before = e.morale;
            e.morale = clamp(e.morale + delta, 100);
            if (!e.morale) week.news.push(e.name + ' resigned after morale fell to zero.');
            else if (before >= 35 && e.morale < 35) week.news.push(e.name + ' has low morale. Consider training or a promotion.');
            return e.morale > 0;
        });
    }

    const payroll = game => round(game.employees.reduce((total, e) => total + e.salary, 0));
    const expansionCost = game => 12000 + game.expansions * 8000;

    function expand(game) {
        if (game.bankrupt) return false;
        const cost = expansionCost(game);
        if (game.money < cost) return false;
        transaction(game, 'Business expansion: new location', -cost);
        game.expansions++;
        return true;
    }

    const upgrades = [
        { name: 'Automation', cost: 2000, weeks: 2, effect: 'Reduce new production costs by 15%.' },
        { name: 'Premium edition', cost: 4000, weeks: 3, effect: 'Raise the guide price by 30%.' },
        { name: 'Wider distribution', cost: 7500, weeks: 4, effect: 'Reach 25% more customers.' }
    ];
    function researchOffer(game, p) {
        const upgrade = upgrades[p.tier];
        if (!upgrade) return null;
        const cost = round(upgrade.cost * (game.industry === 'Technology' ? 0.8 : 1));
        const weeks = upgrade.weeks - (staffPower(game, 'Product development') >= 1 ? 1 : 0);
        return { ...upgrade, cost, weeks };
    }
    function research(game, p) {
        if (game.bankrupt || !game.products.includes(p) || p.research) return false;
        const offer = researchOffer(game, p);
        if (!offer || game.money < offer.cost) return false;
        transaction(game, p.name + ': ' + offer.name + ' research', -offer.cost);
        p.research = offer.weeks;
        return true;
    }
    function progressResearch(game, week) {
        for (const p of game.products) {
            if (p.research && p.tier < upgrades.length && --p.research === 0) {
                week.news.push(p.name + ' unlocked ' + upgrades[p.tier].name + '.');
                p.tier++;
            }
        }
    }
    function referencePrice(budget, game, p) {
        const scale = p?.priceScale ?? (game ? sector(game).scale : 1);
        const quality = p?.tier >= 2 ? 1.3 : 1;
        return round((35 + Math.min(35, Math.sqrt(budget) / 5)) * quality * scale);
    }

    function rivalPressure(game) {
        const base = marketPrice(game);
        return game.competitors.reduce((sum, r) => sum +
            Math.max(0, 1 - r.averagePrice / base) * 0.12 + Math.min(0.04, (r.lines - 1) * 0.006), 0);
    }

    function marketPrice(game) {
        return 42 * sector(game).scale;
    }

    function tradeRivals(game, playerSales, random) {
        const pressure = Math.min(0.35, playerSales / 300);
        const base = marketPrice(game);
        const prices = game.products.filter(p => p.active).map(p => p.price);
        const playerPrice = prices.length ? Math.min(...prices) : base;
        for (const [index, rival] of game.competitors.entries()) {
            const appeal = Math.max(0.8, Math.min(1.35, base / rival.averagePrice));
            const variety = 1 + Math.min(0.35, (rival.lines - 1) * 0.04);
            const units = Math.floor((11 + rival.reputation / 4 + random() * 12) * (1 - pressure) *
                appeal * variety / Math.pow(sector(game).scale, 0.9));
            rival.lastSold = units;
            rival.unitsSold += units;
            rival.revenue = round(rival.revenue + units * rival.averagePrice);
            rival.reputation = round(Math.min(100, rival.reputation + units * 0.035));

            // Rival moves are visible before the player sets next week's prices.
            const target = base * [0.94, 0.78, 1.12][index];
            if ((game.week + index * 2) % 6 === 0) {
                rival.lines++;
                rival.move = 'Launched product ' + rival.lines;
                rival.averagePrice = round(target * 1.05);
            } else if (prices.length && (playerSales > units || playerPrice < rival.averagePrice || index === 1)) {
                rival.averagePrice = round(Math.max(base * 0.55, Math.min(target, playerPrice * 0.95)));
                rival.move = rival.averagePrice < playerPrice ? 'Undercutting your price' : 'Holding a price floor';
            } else {
                rival.averagePrice = round(target);
                rival.move = index === 2 ? 'Premium pricing' : 'Standard pricing';
            }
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

    const milestones = [
        { id: 'first', title: 'First customer', goal: 'Sell your first unit', target: 1, read: g => g.products.reduce((n,p) => n+p.unitsSold,0) },
        { id: 'stock', title: 'Stocked up', goal: 'Store 50 units', target: 50, read: stocked },
        { id: 'team', title: 'Team builder', goal: 'Employ three people', target: 3, read: g => g.employees.length },
        { id: 'group', title: 'Branching out', goal: 'Operate two locations', target: 2, read: g => g.expansions+1 },
        { id: 'profit', title: 'In the black', goal: 'Reach £1,000 in lifetime profit', target: 1000, read: g => g.finances.revenue-g.finances.expenses },
        { id: 'trust', title: 'Household name', goal: 'Reach 75 reputation', target: 75, read: g => g.reputation },
        { id: 'leader', title: 'Market leader', goal: 'Rank first in your industry', target: 1, read: g => rankings(g)[0].player ? 1 : 0 },
        { id: 'million', title: 'Seven figures', goal: 'Reach £1m in sales', target: 1000000, read: g => g.finances.revenue },
        { id: 'billion', title: 'Unicorn', goal: 'Reach a £1bn valuation', target: 1000000000, read: valueOfCompany }
    ];
    function award(game) {
        const earned = [];
        for (const m of milestones) {
            if (!game.awards[m.id] && round(m.read(game)) >= m.target) {
                game.awards[m.id] = game.week;
                earned.push(m.title);
            }
        }
        return earned;
    }

    function decisions(game) {
        const options = [
            { id: 'standard', label: 'Keep the plan', detail: 'Use your listed prices and usual production costs.' }
        ];
        if (game.products.some(p => p.active)) {
            const price = { id: 'sale', label: 'Run a flash sale', detail: 'Cut prices 10% for this week and attract 20% more demand.', price: 0.9, demand: 1.2 };
            const quality = { id: 'quality', label: 'Focus on quality', detail: 'Reach 10% fewer customers. Earn 50% more reputation per sale, capped at two.', demand: 0.9, reputation: 1.5 };
            const outreach = { id: 'outreach', label: 'Host a launch event', detail: 'Spend £250 to lift demand 40% this week.', cost: 250, demand: 1.4 };
            const premium = { id: 'premium', label: 'Offer premium support', detail: 'Charge 15% more per unit. Reach 15% fewer customers.', price: 1.15, demand: 0.85 };
            const rotation = game.event === 'slowdown' ? [price, quality] :
                [[price, outreach], [quality, premium], [outreach, quality], [premium, price]][(game.week - 1) % 4];
            options.push(...rotation);
            if (game.employees.length) options.push({ id: 'rest', label: 'Shorten shifts', detail: 'Improve morale by 12. Demand falls 15% and wages stay the same.', morale: 12, demand: 0.85 });
        } else if (game.employees.length) {
            options.push({ id: 'morale', label: 'Run a team workshop', detail: 'Pay £100 to add 12 morale while sales are on hold.', cost: 100, morale: 12 });
        }
        return options;
    }

    function advance(game, random = Math.random, choice = 'standard') {
        if (game.bankrupt) return null;
        const plan = decisions(game).find(o => o.id === choice);
        if (!plan || (plan.cost && game.money < plan.cost)) return null;
        const week = { week: game.week, news: [], missed: 0, sold: 0, revenue: 0, production: 0, wages: payroll(game) };
        if (plan.cost) transaction(game, plan.label, -plan.cost);
        if (plan.id !== 'standard') week.news.push('Weekly decision · ' + plan.label);
        const event = events[game.event];
        if (game.event !== 'normal') week.news.push(event.name + ' · ' + event.description);
        const staff = role => staffPower(game, role);
        const development = 1 + Math.min(0.5, staff('Product development') * 0.08);
        const marketing = (1 + Math.min(1, staff('Marketing') * 0.2)) *
            (game.industry === 'Entertainment' ? 1.5 : 1);
        const campaignDemand = game.campaigns.reduce((sum, c) => sum + (c.weeksRemaining ? c.boost : 0), 0);
        const rivalRep = game.competitors.reduce((sum, r) => sum + r.reputation, 0) / game.competitors.length;
        const reach = (1 + game.expansions * 0.12) * (1 - rivalRep / 400) * (1 - rivalPressure(game)) * development;

        // Products share an audience. Additional choices attract some extra
        // customers, but a single campaign or salesperson is counted only once.
        const active = game.products.filter(p => p.active);
        const variety = 1 + 0.8 * (1 - 1 / Math.max(1, active.length));
        const customers = (15 + random() * 8 + game.reputation / 4) * variety +
            campaignDemand * marketing + staff('Sales') * 10;
        const seasonal = game.industry === 'Fashion & Clothing' && game.week % 4 === 0;
        if (seasonal) week.news.push('Fashion season · 40% more demand.');
        const perProduct = (plan.demand || 1) * (seasonal ? 1.4 : 1) * (event.demand || 1) * reach * customers / Math.max(1, active.length);
        let carry = 0;
        for (const p of game.products) {
            p.lastSold = 0;
            p.missed = 0;
            if (!p.active) continue;
            const price = Math.max(0.01, round(p.price * (plan.price || 1)));
            const ratio = price / referencePrice(p.developmentCost, game, p);
            const demand = perProduct * (p.tier >= 3 ? 1.25 : 1) * 2 /
                ((1 + Math.pow(ratio, 2.4)) * Math.pow(p.priceScale, 0.9));
            // A fractional order from another product must never turn an
            // unaffordable listing into an accidental windfall.
            if (ratio > 10) continue;
            const wanted = Math.floor(demand + carry);
            carry += demand - wanted;
            const units = p.stockOnly ? Math.min(wanted, p.stock) : wanted;
            p.missed = wanted - units;
            week.missed += p.missed;
            if (!units) continue;
            const income = round(units * price);
            p.lastSold = units;
            p.unitsSold += units;
            p.revenue = round(p.revenue + income);
            transaction(game, p.name + ': ' + units + (units === 1 ? ' unit sold' : ' units sold'), income);
            const production = fulfil(game, p, units);
            week.sold += units;
            week.revenue = round(week.revenue + income);
            week.production = round(week.production + production);
        }
        if (week.wages) transaction(game, 'Weekly employee wages', -week.wages);
        for (const c of game.campaigns) if (c.weeksRemaining > 0) c.weeksRemaining--;
        progressResearch(game, week);
        settleBank(game, week);
        updateMorale(game, week, plan.morale || 0);
        const previous = game.reputation;
        game.reputation = round(Math.min(100, previous + Math.min(2, week.sold * (plan.reputation || 1) * (game.industry === 'Health & Fitness' ? 0.1 : 0.08))));
        week.reputationChange = round(game.reputation - previous);
        tradeRivals(game, week.sold, random);
        recordHistory(game, week);
        game.lastWeek = week;
        for (const title of award(game)) week.news.push('Achievement unlocked · ' + title);
        game.event = nextEvent(game, random);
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
        decisions, upgrades, researchOffer, research, sectors, sector, rivalPressure, events, award, milestones, loanOffers, payment, borrow, payOff,
        grades, trainingCost, payAfterPromotion, train, promote, performance,
        batchDiscount, capacity, stocked, inventory, warehousePrice, growWarehouse, batchCost, manufacture, productionFactor,
        STARTING_CAPITAL, LEDGER_LIMIT, salaries, channels, round, validAmount, migrate, valueOfCompany,
        launch, campaign, campaignBoost, hire, payroll, expand, expansionCost, referencePrice, advance,
        rankings, exportCSV
    };
})();

if (typeof module !== 'undefined') module.exports = Simulation;
