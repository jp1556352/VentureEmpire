'use strict';

const Multiplayer = (() => {
    const prefix = '#multiplayer/';
    let match, incoming, last, planning = false;
    const key = () => PRACTICE ? 'venturelyPracticeMatch' : 'venturelyMatch';
    const offline = () => location.protocol === 'file:';
    const link = () => offline() ? Match.encode(match) :
        (location.href || '').split(/[?#]/)[0] + (PRACTICE ? '?practice=1' : '') + prefix + Match.encode(match);

    function store(next) {
        try {
            if (storage().getItem(key()) !== last) {
                message('notice','Another tab changed this match. Reopen Multiplayer for the latest turn.','error');
                return false;
            }
            const code = next ? Match.encode(next) : null;
            if (next) storage().setItem(key(),code);
            else storage().removeItem(key());
            match = next;
            last = code;
            return true;
        } catch {
            message('notice','There is no space to save this match. Your last saved turn is unchanged.','error');
            return false;
        }
    }
    function lobby() {
        return `<section class="welcome duel-welcome">
            <div><p class="eyebrow">2 TO 4 PLAYERS · TURN BASED</p>
            <h2>One market.<br><span>Who's taking it?</span></h2>
            <p>Start with £50,000 each. Decide how much to make, set your price and win customers from your friends. Finish with the most cash to win.</p></div>
            <div class="duel-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </section>
        <div class="duel-grid">
            <form id="matchSetup" class="setup-panel" novalidate>
                <p class="eyebrow">NEW MATCH</p><h2>Who's playing?</h2>
                <div class="form-grid city-grid">${[1,2,3,4].map(i => `<div>
                    <label for="firm${i}">Company ${i}${i>2 ? ' (optional)' : ''}</label>
                    <input id="firm${i}" maxlength="24" placeholder="${['Nova','Orbit','Ember','Atlas'][i-1]}" autocomplete="off"></div>`).join('')}</div>
                <label for="matchLength">Match length</label>
                <select id="matchLength">${Match.lengths.map(n=>`<option value="${n}">${n} weeks</option>`).join('')}</select>
                <button>Start match ↗</button><p id="errorMessage" role="alert"></p>
            </form>
            <section class="content-panel"><p class="eyebrow">PLAY TOGETHER</p><h2>Pass the device or send a ${offline() ? 'code' : 'link'}</h2>
                <p class="muted">Take turns on one screen, or ${offline() ? 'send the latest turn code to the next player. They can paste it below in their copy of the game.' : 'copy the new link after each turn and send it to the next player. Open the latest link to continue.'}</p>
                <p class="week-news">Your solo business stays separate. Use made-up company names. Anyone with the match details can read and play the moves.</p>
                ${joinForm()}
            </section>
        </div>`;
    }
    function joinForm() {
        return `<form id="matchImport" class="setup-panel" novalidate>
            <label for="turnLink">Got a turn link or code?</label><input id="turnLink" autocomplete="off" placeholder="Paste a link or code from a friend">
            <button class="secondary-button spaced">Check match</button><p role="alert" class="negative preview" id="linkError"></p>
        </form>`;
    }
    function share(state) {
        const format = offline() ? 'code' : 'link';
        return `<div class="turn-share">
            <label for="matchLink">${state.complete ? 'Share results' : 'Play on another device'}</label>
            <div><input id="matchLink" readonly value="${esc(link())}">
                <button class="secondary-button" data-action="match-copy">Copy ${state.complete ? 'results' : 'turn'} ${format}</button></div>
            <p class="muted" id="copyStatus" role="status">Send this ${format} to ${state.complete ? 'the other players' : esc(state.players[state.turn].name)}. ${state.complete ? '' : 'Share a fresh ' + format + ' after each turn.'} Anyone with it can read the moves.</p>
        </div>`;
    }
    function trade(state) {
        const player = state.players[state.turn];
        const lastRound = state.history.at(-1)?.[state.turn];
        const quantity = Math.min(Math.max(0,state.market.buyers / match.names.length - player.stock),Math.floor(player.cash / Match.cost));
        return `<form class="setup-panel trade-panel" id="matchTrade" novalidate>
            <p class="eyebrow">${esc(player.name)} · WEEK ${state.round} OF ${match.length}</p>
            <h2>${esc(state.market.name)} · ${units(state.market.buyers)} buyers</h2>
            <p class="muted preview">Lower prices and more advertising attract a larger share of this week's buyers. Selling 40 units earns a reputation point, up to eight per week. Spare stock carries over.</p>
            <div class="detail-grid compact-grid">
                ${detail('Your cash',cash(player.cash))}${detail('In stock',units(player.stock))}
                ${detail('Reputation',player.reputation + ' / 100')}${detail('Cost per unit',cash(Match.cost))}
            </div>
            <div class="form-grid">
                <div><label for="turnPrice">Price (£20 to £100)</label><input id="turnPrice" type="number" min="20" max="100" step="1" value="${lastRound?.price ?? 45}"></div>
                <div><label for="turnQuantity">Make (0 to 900 units)</label><input id="turnQuantity" type="number" min="0" max="900" step="1" value="${quantity}"></div>
                <div><label for="turnAds">Ads (£0 to £5,000)</label><input id="turnAds" type="number" min="0" max="5000" step="1" value="0"></div>
            </div>
            <p class="week-news" id="turnGuide" aria-live="polite">Spend ${cash(quantity * Match.cost)} now · ${units(player.stock+quantity)} units to sell.</p>
            <div class="button-row"><button>Lock in turn</button><button class="secondary-button" type="button" data-action="match-back">Back</button></div>
            <p id="errorMessage" role="alert"></p>
        </form>`;
    }
    function readOrder() {
        return ['turnPrice','turnQuantity','turnAds'].map(id => value(id) === '' ? NaN : Number(value(id)));
    }
    function guide() {
        const order = readOrder(), state = Match.play(match), player = state.players[state.turn];
        const [price,qty,ads] = order;
        byId('turnGuide').textContent = Match.valid(player,order) ?
            `Spend ${cash(qty*Match.cost+ads)} now · ${units(player.stock+qty)} units available · ${cash(price - Match.cost)} margin per sale before ads.` :
            'Use whole numbers within the limits. Spending cannot exceed your cash.';
    }
    function results(state) {
        return `<section class="content-panel">
            <p class="eyebrow">${state.complete ? 'FINAL RESULTS' : 'STANDINGS'}</p><h2>${state.history.length} of ${match.length} weeks played</h2>
            <p class="muted">Each company starts with £50,000. After everyone locks in, you all sell to the same market. The highest closing cash wins. Unsold stock has no final cash value.</p>
            <div class="numbers-table"><table aria-label="Standings"><thead><tr>
                <th>Company</th><th>Cash</th><th>Sales revenue</th><th>Stock</th><th>Reputation</th></tr></thead>
                <tbody>${state.standings.map(p => `<tr class="${state.winners.includes(p.name) ? 'positive' : ''}"><th>${esc(p.name)}</th>
                    <td>${cash(p.cash)}</td><td>${cash(p.revenue)}</td><td>${units(p.stock)}</td><td>${p.reputation}</td></tr>`).join('')}</tbody></table></div>
            ${state.history.map((week,i) => `<details ${i === state.history.length - 1 ? 'open' : ''}><summary>Week ${i+1} results</summary>
                <div class="numbers-table"><table><thead><tr><th>Company</th><th>Price</th><th>Made</th><th>Ads</th><th>Sold</th><th>Missed</th><th>Cash change</th></tr></thead>
                <tbody>${week.map(p=>`<tr><th>${esc(p.name)}</th><td>${cash(p.price)}</td><td>${units(p.qty)}</td><td>${cash(p.ads)}</td>
                    <td>${units(p.sold)}</td><td>${units(p.missed)}</td><td class="${tone(p.flow)}">${cash(p.flow)}</td></tr>`).join('')}</tbody>
                </table></div></details>`).reverse().join('')}
        </section>`;
    }
    function matchPage() {
        const state = Match.play(match);
        const player = state.players[state.turn];
        const title = state.complete ? state.winners.length === 1 ? esc(state.winners[0]) + ' wins!' : 'Draw · ' + state.winners.map(esc).join(' &amp; ') :
            'Pass to ' + esc(player.name);
        return `${planning && !state.complete ? trade(state) : `<section class="content-panel duel-table">
            <p class="eyebrow">${state.complete ? 'MATCH COMPLETE' : 'WEEK ' + state.round + ' OF ' + match.length + ' · TURN ' + (state.turn + 1) + ' OF ' + state.players.length}</p>
            <h2>${title}</h2>
            ${state.complete ? '' : `<p class="muted">${state.market.name} · ${units(state.market.buyers)} potential customers this week.</p>
                <button data-action="match-play">Plan my turn ↗</button>`}
            ${share(state)}</section>`}
            ${results(state)}
            <section class="content-panel">${joinForm()}
                <button class="danger-button" data-action="match-reset">${state.complete ? 'Start another match' : 'End match'}</button></section>`;
    }

    function invitation(code) {
        incoming = Match.decode(code);
        const status = incoming ? Match.compare(match,incoming) : 'invalid';
        const goBack = '<a href="#multiplayer">Back to Multiplayer</a>';
        if (status === 'invalid') return `<div class="notice error">Incomplete or invalid turn link. ${goBack}</div>`;
        if (status === 'old') return `<div class="notice">A newer turn is already saved here. ${goBack}</div>`;
        if (status === 'conflict') return `<div class="notice error">The moves in this link differ from the saved match. Ask for the latest shared turn. ${goBack}</div>`;
        if (status === 'same') return matchPage();
        const state = Match.play(incoming);
        return `<section class="content-panel duel-table"><p class="eyebrow">SHARED MATCH</p>
            <h2>${incoming.names.map(esc).join(' vs ')}</h2>
            <p class="muted">${state.complete ? 'Final results' : 'Week ' + state.round + ' of ' + incoming.length + ' · Next to play is ' + esc(state.players[state.turn].name)}</p>
            ${match && status === 'new' ? '<p class="negative preview">Joining will replace the multiplayer match on this device. Your solo company stays separate.</p>' : ''}
            <div class="button-row"><button data-action="match-join">${status === 'next' ? 'Load latest turn' : 'Join match'}</button>${goBack}</div>
        </section>`;
    }
    function page() {
        const heading = `<header class="topbar"><div><p class="eyebrow">SHARED MARKET</p><h1 tabindex="-1">Multiplayer</h1></div>
            <a class="muted" href="#dashboard">Back to solo</a></header>`;
        try { last = storage().getItem(key()); }
        catch { return heading + '<p class="notice error">Multiplayer needs browser storage to keep track of turns.</p>'; }
        match = Match.decode(last);
        incoming = null;
        if (last && !match) return heading + '<p class="notice error">This match could not be read. Your solo save is separate.</p><button data-action="match-reset">Clear damaged match</button>';
        if (location.hash.startsWith(prefix)) return heading + invitation(location.hash.slice(prefix.length));
        return heading + (match ? matchPage() : lobby());
    }
    function submit(id) {
        if (id === 'matchSetup' && !match) {
            const names = [1,2,3,4].map(i=>value('firm'+i));
            const next = Match.create(names.filter(Boolean),Number(value('matchLength')));
            if (!next || !names[0] || !names[1]) return formError('Enter two to four different company names, starting with companies 1 and 2.');
            if (store(next)) navigate('multiplayer');
        } else if (id === 'matchTrade' && planning && match) {
            const next = Match.submit(match,readOrder());
            if (!next) return formError('Enter whole numbers within the limits and stay within your cash balance.');
            if (store(next)) {
                planning = false;
                navigate('multiplayer', Match.play(next).turn === 0 ? 'Trading complete. Check the results below.' : 'Turn saved. Pass the device or share the new turn.');
            }
        } else if (id === 'matchImport') {
            const code = value('turnLink').split(prefix).at(-1);
            if (!Match.decode(code)) {
                byId('linkError').textContent = 'Check that you copied the whole link or code.';
                return;
            }
            navigate('multiplayer/' + code);
        }
    }
    async function action(el) {
        switch (el.dataset.action) {
            case 'match-join':
                if (incoming && store(incoming)) navigate('multiplayer');
                break;
            case 'match-play':
                planning = true;
                navigate('multiplayer');
                break;
            case 'match-back':
                planning = false;
                navigate('multiplayer');
                break;
            case 'match-copy': {
                const field = byId('matchLink'), status = byId('copyStatus');
                try {
                    await navigator.clipboard.writeText(field.value);
                    status.textContent = 'Copied. Share it with the other players.';
                } catch {
                    field.select();
                    status.textContent = 'Copy the selected text and send it to the next player.';
                }
                break;
            }
            case 'match-reset':
                ask('End this match?', 'Clear only the multiplayer match on this device. Your solo company is unchanged.', 'Clear match', () => {
                    if (store(null)) navigate('multiplayer');
                });
                break;
        }
    }
    return {page,submit,action,guide,leave:()=>{ planning = false; }};
})();
