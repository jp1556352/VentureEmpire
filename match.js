'use strict';

// A match is a short replay of choices, never a copy of a single-player save.
// Every device calculates the same sales from the same completed rounds.
const Match = (() => {
    const lengths = [6,12,24];
    const opening = 50000;
    const cost = 20;
    const seasons = [
        ['Steady market',250], ['Launch season',330], ['Budget squeeze',190],
        ['Busy weekend',300], ['Quiet spell',210], ['Festival',385]
    ];
    function create(names, length, id = Math.random().toString(36).slice(2,10).padStart(8,'0')) {
        if (!Array.isArray(names) || names.length < 2 || names.length > 4 || !lengths.includes(length) ||
            typeof id !== 'string' || !/^[a-z0-9]{8}$/.test(id)) return null;
        if (names.some(name => typeof name !== 'string' || !name.trim() || name.length > 24)) return null;
        names = names.map(n => n.trim());
        if (new Set(names.map(n => n.toLowerCase())).size !== names.length) return null;
        return {id, names, length, orders:[]};
    }

    function market(match, round) {
        const [name,buyers] = seasons[(round-1) % seasons.length];
        return {name, buyers:buyers * match.names.length};
    }
    function valid(player, order) {
        if (!player || !Array.isArray(order) || order.length !== 3 || !order.every(Number.isInteger)) return false;
        const [price, quantity, ads] = order;
        return price >= 20 && price <= 100 && quantity >= 0 && quantity <= 900 && ads >= 0 && ads <= 5000 &&
            cost * quantity + ads <= player.cash;
    }
    function closeRound(players, orders, buyers) {
        // All players face the same pool. Allocation is simultaneous so
        // entering a decision first never gives priority on a sale.
        const appeal = orders.map(([price,qty,ads], i) => (players[i].stock + qty > 0 ?
            (1 + Math.sqrt(ads / 1200) + players[i].reputation / 100) * Math.pow(42 / price, 1.8) : 0));
        const total = appeal.reduce((a,b) => a+b,0);
        return players.map((p,i) => {
            const [price,qty,ads] = orders[i];
            const wanted = total ? Math.floor(buyers * appeal[i] / total) : 0;
            const sold = Math.min(p.stock + qty, wanted);
            const revenue = sold * price;
            const flow = revenue - qty * cost - ads;
            p.stock += qty - sold;
            p.cash += flow;
            p.revenue += revenue;
            p.reputation = Math.min(100, p.reputation + Math.min(8, Math.floor(sold/40)));
            return {name:p.name, price, qty, ads, sold, missed:wanted-sold, revenue, flow, cash:p.cash, stock:p.stock};
        });
    }

    function play(match) {
        if (!match || !Array.isArray(match.orders) || match.orders.length > match.length * match.names.length) return null;
        const players = match.names.map(name => ({name,cash:opening,stock:0,revenue:0,reputation:0}));
        const history = [];
        const count = players.length;
        for (let i=0; i<match.orders.length; i++) {
            const seat = i % count;
            if (!valid(players[seat],match.orders[i])) return null;
            if (seat === count-1) {
                const round = market(match, history.length+1);
                history.push(closeRound(players, match.orders.slice(i-count+1,i+1), round.buyers));
            }
        }
        const complete = history.length === match.length;
        const turn = match.orders.length % count;
        const standings = [...players].sort((a,b) => b.cash - a.cash);
        return {players,standings,history,complete,turn,round:history.length+1,market:market(match,history.length+1),
            winners:complete ? standings.filter(p => p.cash === standings[0].cash).map(p => p.name) : []};
    }

    function submit(match, order) {
        const state = play(match);
        if (!state || state.complete || !valid(state.players[state.turn],order)) return null;
        return {...match,orders:[...match.orders,[...order]]};
    }

    // Compact links fit a full four-player season. The numbers contain only
    // price, quantity and ad spend. Never accept a balance or score from a link.
    function encode(match) {
        const moves = match.orders.map(([p,q,a]) => ((p*1000 + q)*10000 + a).toString(36));
        return ['v1',match.id,match.length,moves.join('-'),encodeURIComponent(JSON.stringify(match.names))].join('/');
    }
    function decode(code) {
        if (typeof code !== 'string' || code.length > 2400) return null;
        try {
            const [v,id,length,moves,names,...extra] = code.split('/');
            if (extra.length || v !== 'v1') return null;
            const match = create(JSON.parse(decodeURIComponent(names)),Number(length),id);
            if (!match) return null;
            match.orders = !moves ? [] : moves.split('-').map(move => {
                const n = parseInt(move,36);
                return [Math.floor(n / 10000000),Math.floor(n / 10000) % 1000,n % 10000];
            });
            if (encode(match) !== code || !play(match)) return null;
            return match;
        } catch { return null; }
    }
    function compare(current, incoming) {
        if (!current || current.id !== incoming.id) return 'new';
        const n = Math.min(current.orders.length,incoming.orders.length);
        const prefix = match => encode({...match,orders:match.orders.slice(0,n)});
        if (prefix(current) !== prefix(incoming)) return 'conflict';
        if (current.orders.length > incoming.orders.length) return 'old';
        return current.orders.length === incoming.orders.length ? 'same' : 'next';
    }
    return {create, play, valid, submit, encode, decode, compare, lengths, cost, opening};
})();
if (typeof module !== 'undefined') module.exports = Match;
