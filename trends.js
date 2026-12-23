'use strict';

// Only the metric and date range are view preferences. Each datapoint comes
// from a completed trading week in the current company's save.
const Trends = (() => {
    const labels = { revenue: 'Revenue', profit: 'Profit', expenses: 'Costs', cash: 'Cash', share: 'Market share' };
    const colours = { revenue: '#B6FF45', profit: '#53e3c1', expenses: '#ffaf70', cash: '#7fbaff', share: '#bcadff' };
    const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
    const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
    let metric = 'revenue';
    let span = 12;
    const points = game => game.history.slice(-span);
    const format = n => metric === 'share' ? n.toFixed(2) + '%' : gbp.format(n);

    function values(rows, i) {
        const row = rows[i];
        const diff = i ? Simulation.round(row[metric] - rows[i - 1][metric]) : null;
        const text = diff === null ? 'First week in view' : diff === 0 ? 'Unchanged' :
            (diff > 0 ? '+' : '−') + (metric === 'share' ? Math.abs(diff).toFixed(2) + ' pp' : format(Math.abs(diff))) + ' vs previous week';
        const good = metric === 'expenses' ? diff < 0 : diff > 0;
        return `<div><small>${Simulation.weekLabel(row.week)} · ${labels[metric]}</small>
            <strong>${format(row[metric])}</strong></div>
            <span class="${diff ? (good ? 'positive' : 'negative') : ''}">${text}</span>`;
    }

    function scale(rows) {
        const data = rows.map(row => row[metric]);
        const low = Math.min(0, ...data);
        const high = metric === 'share' ? 100 : Math.max(low === 0 ? 1 : 0, ...data);
        return { data, low, high };
    }

    function plot(rows, selected) {
        const { data, low, high } = scale(rows);
        const x = i => (i + 0.5) * 1000 / rows.length;
        const y = n => 8 + 164 * (high - n) / (high - low);
        const coords = data.map((n, i) => x(i) + ' ' + y(n)).join(' L');
        const label = n => metric === 'share' ? n + '%' : (n < 0 ? '−' : '') + '£' + compact.format(Math.abs(n));
        return `<div class="plot">
            <div class="scale"><span>${label(high)}</span><span>${label(low)}</span></div>
            <div class="plot-area" id="plotArea">
                <svg viewBox="0 0 1000 180" preserveAspectRatio="none" aria-hidden="true">
                    <defs><linearGradient id="trendBarGradient" x1="0" y1="1" x2="0" y2="0">
                        <stop stop-color="#B6FF45"/><stop offset="1" stop-color="#B6FF45"/>
                    </linearGradient></defs>
                    ${[8,49,90,131,172].map(n => `<path stroke="#3B3B55" d="M0 ${n} H1000"/>`).join('')}
                    <path stroke="#575775" stroke-dasharray="5 5" d="M0 ${y(0)} H1000"/>
                    ${data.map((v,i) => {
                        const step = 1000 / rows.length, width = Math.max(1,step * .78);
                        const top = Math.min(y(v),y(0)), height = Math.abs(y(v)-y(0));
                        return `<rect x="${i*step + (step-width)/2}" y="${top}" width="${width}" height="${height}" rx="3" fill="url(#trendBarGradient)"/>`;
                    }).join('')}
                </svg>
                <div class="cursor-line" style="left:${x(selected) / 10}%;--marker:${y(data[selected]) / 1.8}%"></div>
                <input type="range" id="trendWeek" min="0" max="${rows.length - 1}" step="1" value="${selected}"
                    aria-label="Inspect trading week" aria-valuetext="${Simulation.weekLabel(rows[selected].week)}, ${format(data[selected])}">
            </div>
            <div class="ticks"><span>${Simulation.weekLabel(rows[0].week)}</span><span>${rows.length === 1 ? 'One week recorded' : Simulation.weekLabel(rows.at(-1).week)}</span></div>
        </div>`;
    }

    function content(game) {
        const rows = points(game);
        if (!rows.length) return `<p class="eyebrow">PERFORMANCE</p><h2>Weekly trends</h2>
            <p class="muted">Advance a week to plot revenue, profit, costs, cash and market share. Your chart starts with the first week you finish in this version.</p>`;
        const i = rows.length - 1;
        return `<div class="chart-top"><h2>Weekly trends</h2>
                <select id="trendRange" aria-label="Chart period">${[4,12,26,52,104].map(n =>
                    `<option value="${n}" ${n === span ? 'selected' : ''}>Last ${n} weeks</option>`).join('')}</select>
            </div>
            <div class="metrics">${Object.entries(labels).map(([key, name]) =>
                `<button data-action="metric" data-key="${key}" aria-pressed="${key === metric}">${name}</button>`).join('')}</div>
            <div id="trendValues" aria-live="polite">${values(rows, i)}</div>
            <div id="trendPlot" style="color:${colours[metric]}">${plot(rows, i)}</div>
            <details><summary>View weekly figures</summary>
                <p class="muted">Profit includes one-off costs. Cash is the closing balance. Market share is based on units sold.</p>
                <div class="numbers-table"><table><thead><tr><th>Week</th><th>Revenue</th><th>Profit</th>
                    <th>Costs</th><th>Cash</th><th>Share</th></tr></thead>
                    <tbody>${rows.reverse().map(r => `<tr><th>${Simulation.weekLabel(r.week)}</th><td>${gbp.format(r.revenue)}</td>
                    <td>${gbp.format(r.profit)}</td><td>${gbp.format(r.expenses)}</td><td>${gbp.format(r.cash)}</td>
                    <td>${r.share.toFixed(2)}%</td></tr>`).join('')}</tbody>
                </table></div>
            </details>`;
    }

    function select(game, i) {
        const rows = points(game);
        if (!rows[i]) return;
        const slider = document.getElementById('trendWeek');
        const line = document.querySelector('.cursor-line');
        const { data, low, high } = scale(rows);
        slider.value = i;
        slider.setAttribute('aria-valuetext', Simulation.weekLabel(rows[i].week) + ', ' + format(data[i]));
        line.style.left = (100 * (i + 0.5) / rows.length) + '%';
        line.style.setProperty('--marker', (8 + 164 * (high - data[i]) / (high - low)) / 1.8 + '%');
        document.getElementById('trendValues').innerHTML = values(rows, i);
    }

    function pointer(game, event) {
        if (event.target.id !== 'trendWeek' || event.pointerType !== 'mouse') return;
        const rect = event.target.getBoundingClientRect();
        const nearest = Math.round((event.clientX - rect.left) * Number(event.target.max) / rect.width);
        if (Number(event.target.value) !== nearest) select(game, nearest);
    }

    function choose(game, button) {
        if (!Object.hasOwn(labels, button.dataset.key)) return;
        metric = button.dataset.key;
        document.getElementById('trends').innerHTML = content(game);
        document.querySelector('[data-key="' + metric + '"]').focus({ preventScroll: true });
    }

    function range(game, n) {
        if (![4,12,26,52,104].includes(n)) return;
        span = n;
        document.getElementById('trends').innerHTML = content(game);
        document.getElementById('trendRange').focus({ preventScroll: true });
    }
    const panel = game => `<section class="content-panel" id="trends">${content(game)}</section>`;
    return { panel, choose, select, pointer, range };
})();
