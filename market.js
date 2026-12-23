'use strict';

const Market = (() => {
    const columns = [
        ['rank','Rank',n => '#' + n], ['name','Company',n => esc(n)], ['difficulty','AI',n => n + '/5'],
        ['averagePrice','Avg price',n => cash(n)], ['reputation','Reputation',n => n.toFixed(2)], ['quality','Quality / 100',n => n.toFixed(1)],
        ['lines','Lines',number], ['lastSold','Last week',number], ['share','Share',n => n.toFixed(1) + '%'],
        ['unitsSold','All units',number], ['revenue','Revenue',n => cash(n)], ['score','Market value',n => cash(n)]
    ];
    function number(n) { return units(n); }
    let rows, selected, sort, direction;

    function summary(row) {
        const own = rows.find(r => r.player);
        const difference = sim.round(row.averagePrice - own.averagePrice);
        const caption = row.averagePrice == null ? 'Put a product on sale to appear on the map.' :
            row.player ? 'Your average across active products.' :
            own.averagePrice == null ? 'Launch a product to compare prices.' :
            !difference ? 'Matches your average price.' : cash(Math.abs(difference)) + (difference > 0 ? ' above' : ' below') + ' your price.';
        return `<p class="eyebrow">${row.player ? 'YOUR COMPANY' : 'AI · ' + row.difficulty + '/5'} · #${row.rank}</p>
            <h3>${esc(row.name)}</h3>
            <div class="detail-grid compact-grid">
                ${detail('Avg price',row.averagePrice == null ? 'Off sale' : cash(row.averagePrice))}
                ${detail('Quality',row.quality == null ? 'Off sale' : row.quality.toFixed(1) + '/100')}
                ${detail('Reputation',row.reputation.toFixed(2))}
                ${detail('Units last week',units(row.lastSold))}
                ${detail('Market share',row.share == null ? '—' : row.share.toFixed(1) + '%')}
            </div>
            <p class="muted preview">${caption}</p>
            <a class="inline-link" href="#${row.player ? 'products' : 'competition'}">${row.player ? 'Manage products' : 'See competition'} ↗</a>`;
    }

    function plot() {
        const priced = rows.filter(r => r.averagePrice != null && r.quality != null);
        const highest = Math.max(1,...priced.map(r => r.averagePrice));
        const tick = 10 ** Math.floor(Math.log10(highest / 4));
        const step = Math.ceil(highest * 1.15 / (4 * tick)) * tick;
        const palette = ['#b8d9f2','#f4d6a0','#d8c6ee','#b9dfca','#f2c3c6'];
        const dots = priced.map((r,i) => `<button class="map-dot ${r.player ? 'you' : ''}" data-action="market-pick" data-id="${r.rank}"
            aria-pressed="${r.rank === selected.rank}" aria-label="${esc(r.name)} · ${cash(r.averagePrice)} · quality ${r.quality}/100"
            title="${esc(r.name)} · ${cash(r.averagePrice)} · quality ${r.quality}/100" style="left:${r.quality}%;bottom:${r.averagePrice * 25 / step}%;background:${r.player ? 'var(--accent)' : palette[i%palette.length]}">${esc(r.name)}${r.player ? ' (you)' : ''}</button>`);
        return `<div class="map-figure">
            <p class="eyebrow" style="text-align:center">Higher price ↑</p>
            <div class="map-plot quality-map">
                <span class="map-cross horizontal"></span><span class="map-cross vertical"></span>
                ${[0,1,2,3,4].map(i => `<span class="axis-y" style="bottom:${i*25}%">£${(step*i).toLocaleString('en-GB',{notation:'compact'})}</span><span class="axis-x" style="left:${i*25}%">${i*25}</span>`).join('')}
                ${dots.join('')}
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px"><span>← Lower quality</span><span>Higher quality →</span></div>
            <p class="eyebrow">Lower price ↓ · Quality / 100</p>
        </div>`;
    }

    function table() {
        return `<table aria-label="Company data for ${esc(game.activeLocation)}"><thead><tr>
            ${columns.map(([k,label]) => `<th scope="col" aria-sort="${k !== sort ? 'none' : direction > 0 ? 'ascending' : 'descending'}">
                <button data-action="market-sort" data-id="${k}">${label} ${k !== sort ? '↕' : direction > 0 ? '↑' : '↓'}</button></th>`).join('')}
            </tr></thead><tbody>${rows.map(r => `<tr class="${r.player ? 'you' : ''}" data-rank="${r.rank}" aria-selected="${selected.rank === r.rank}">
                ${columns.map(([k,,format]) => `<td>${k === 'name' ?
                    `<button data-action="market-pick" data-id="${r.rank}" aria-pressed="${r.rank === selected.rank}">${esc(r.name)}</button>` :
                    r[k] == null ? '—' : format(r[k])}</td>`).join('')}
            </tr>`).join('')}</tbody></table>`;
    }

    function page() {
        rows = sim.marketRows(game);
        selected = rows.find(r => r.player);
        sort = 'rank';
        direction = 1;
        csvURL = URL.createObjectURL(new Blob(['\uFEFF',sim.marketCSV(rows)], {type:'text/csv;charset=utf-8'}));
        return header('MARKET INTELLIGENCE','Market map') + `
            <section class="content-panel market-panel">
                <div class="item-card-heading"><h2>Price and quality</h2><span class="status status-live">You · #${selected.rank}</span></div>
                <p class="muted">Quality reflects product features and premium research; competitor quality is estimated from strategy and reputation. Select a company to compare.</p>
                <div class="map-layout">${plot()}<aside id="mapSummary" aria-live="polite">${summary(selected)}</aside></div>
            </section>
            <section class="content-panel">
                <div class="item-card-heading"><h2>Market spreadsheet</h2>
                    <div class="export-market"><button class="small-button" data-action="market-excel">Excel with map ↓</button>
                    <a id="marketCSV" class="secondary-button export-link" download="ventureempire-market-week-${game.week}.csv" href="${esc(csvURL)}">CSV ↓</a></div></div>
                <p class="muted">${esc(game.activeLocation)} · ${game.lastWeek ? 'Share is based on units sold in ' + sim.weekLabel(game.lastWeek.week) + '.' : 'Trade for one week to see market share.'}
                    Prices are current. Revenue and total units cover all weeks. Select a heading to sort.</p>
                <div class="numbers-table market-table" tabindex="0" id="marketSheet">${table()}</div>
            </section>`;
    }
    function action(el) {
        if (el.dataset.action === 'market-excel') {
            const file = document.createElement('a');
            const url = URL.createObjectURL(MarketExport.build(rows,game.activeLocation,game.week));
            file.href = url;
            file.download = 'ventureempire-market-week-' + game.week + '.xlsx';
            file.click();
            setTimeout(() => URL.revokeObjectURL(url),30000);
            return;
        }
        if (el.dataset.action === 'market-pick') {
            const row = rows.find(r => r.rank === Number(el.dataset.id));
            if (!row) return;
            selected = row;
            byId('mapSummary').innerHTML = summary(selected);
            for (const item of main.querySelectorAll('[data-action="market-pick"]')) item.setAttribute('aria-pressed', String(item.dataset.id === el.dataset.id));
            for (const item of main.querySelectorAll('[data-rank]')) item.setAttribute('aria-selected', String(item.dataset.rank === el.dataset.id));
        } else if (el.dataset.action === 'market-sort') {
            const key = el.dataset.id;
            if (!columns.some(([k]) => k === key)) return;
            direction = sort === key ? -direction : 1;
            sort = key;
            rows.sort((a,b) => {
                if (a[key] === b[key]) return a.rank - b.rank;
                if (a[key] == null || b[key] == null) return a[key] == null ? 1 : -1;
                return direction * (key === 'name' ? a.name.localeCompare(b.name) : a[key] - b[key]);
            });
            const sheet = byId('marketSheet');
            sheet.innerHTML = table();
            sheet.querySelector(`[data-id="${key}"]`)?.focus({preventScroll:true});
            URL.revokeObjectURL(csvURL);
            csvURL = URL.createObjectURL(new Blob(['\uFEFF',sim.marketCSV(rows)], {type:'text/csv;charset=utf-8'}));
            byId('marketCSV').href = csvURL;
        }
    }
    return {page,action};
})();
