'use strict';

// This view reads the active catalogue and a storage size. Never retain a reference
// to the company, mutate its records or use the paid Industrial layout as a preset.
const FactoryFloor = (() => {
    const lines = {
        Electronics: ['Electronics', 'Circuit prep', 'Assembly',
            'Prepare the circuit boards and components for fitting.',
            'Fit the boards, wiring and casing together before testing.'],
        Automotive: ['Automotive', 'Forming', 'Assembly',
            'Form separate panels and parts ready for the assembly line.',
            'Bring the frame, panels and components together in sequence.'],
        Clothing: ['Clothing', 'Cutting', 'Stitching',
            'Cut fabric panels from the pattern. A good fit between pieces reduces waste.',
            'Stitch the cut panels together and finish the seams.'],
        Accessories: ['Accessories', 'Cutting', 'Fitting',
            'Cut the individual pieces to the required shape.',
            'Join the pieces and fit the final details before inspection.'],
        'Food & Drink': ['Food and drink', 'Mixing', 'Portioning',
            'Combine the ingredients into a batch before dividing it into units.',
            'Divide the batch into consistent portions ready for checks.'],
        Other: ['General goods', 'Processing', 'Assembly',
            'Prepare the materials and shape them into usable parts.',
            'Combine the prepared parts into a finished item.']
    };
    const physical = p => typeof p?.category === 'string' && Object.hasOwn(lines, p.category);
    const available = game => Array.isArray(game?.products) && game.products.some(physical);

    function preset(product, capacity) {
        if (!physical(product)) return null;
        const [name, prepare, assemble, preparation, assembly] = lines[product.category];
        return {
            name, category: product.category,
            racks: Number.isFinite(capacity) && capacity > 250 ? (capacity > 500 ? 3 : 2) : 1,
            stations: [
                ['Delivery bay', 'Incoming vehicles dock here so materials can be unloaded.'],
                ['Unloading', 'A forklift moves incoming pallets from the vehicle to storage.'],
                ['Materials', 'Raw materials wait here until the line needs them.'],
                [prepare, preparation], [assemble, assembly],
                ['Quality control', 'Check the product for faults before spending time and materials on packaging.'],
                ['Packing', 'Protect each checked product and label it for storage and dispatch.'],
                ['Finished goods', 'Packed products wait here for orders. Check Warehouse for actual stock levels.'],
                ['Dispatch', 'Group the packed orders by destination and load them for delivery.'],
                ['Delivery truck', 'The delivery vehicle takes the completed orders to customers.']
            ]
        };
    }

    function page(game) {
        if (!available(game)) return `<section class="content-panel">
            <h2>No physical products here</h2>
            <p>Launch a physical product in <a href="#products">Products</a> to see its factory layout.</p></section>`;
        const products = game.products.filter(physical);
        const plan = preset(products[0], sim.capacity(game));
        const choice = products.length > 1
            ? `<select aria-label="Product to view" id="floorProduct">${products.map((p,i) =>
                `<option value="${i}">${esc(p.name)} · ${esc(p.category)}</option>`).join('')}</select>`
            : `<strong>${esc(products[0].name)}</strong>`;
        return `<section class="ff" aria-labelledby="floorTitle">
            <div class="ff-toolbar">
                <div class="ff-title"><h2 id="floorTitle">${plan.name} line</h2>${choice}</div>
                <div class="ff-zoom" aria-label="View controls" role="group">
                    <button type="button" data-zoom="-1" aria-label="Zoom out" disabled>−</button>
                    <button type="button" data-zoom="0" aria-label="Reset zoom, currently 100%" title="Reset zoom">100%</button>
                    <button type="button" data-zoom="1" aria-label="Zoom in">+</button>
                </div>
            </div>
            <div class="ff-body">
                <div class="ff-viewport" role="region" aria-label="Factory layout" tabindex="0">
                    <div class="ff-board">
                        <canvas aria-hidden="true"></canvas>
                        <ol aria-label="Production sequence">${plan.stations.map(([label], i) =>
                            `<li><button type="button" aria-controls="floorInfo" aria-pressed="${i === 0}">
                                <span><b>${String(i+1).padStart(2,'0')}</b><span>${label}</span></span>
                            </button></li>`).join('')}</ol>
                    </div>
                </div>
                <div class="ff-caption">
                    <canvas class="ff-detail" width="352" height="280" aria-hidden="true"></canvas>
                    <div id="floorInfo" role="status" aria-atomic="true">
                        <h3>${plan.stations[0][0]}</h3><p>${plan.stations[0][1]}</p>
                    </div>
                    <div class="ff-steps">
                        <button type="button" data-step="-1" aria-label="Previous station" disabled>←</button>
                        <button type="button" data-step="1" aria-label="Next station">→</button>
                    </div>
                </div>
            </div>
        </section>
        <div class="ff-note"><span>Preset layout. People, equipment and goods are illustrative.</span>
            <a href="#warehouse">View warehouse →</a></div>`;
    }

    // Use the same route for the painted belts, the controls and the reading order.
    function positions(count, columns) {
        return Array.from({length: count}, (_, i) => {
            const row = Math.floor(i / columns), col = i % columns;
            return {row, col: row % 2 ? columns - 1 - col : col};
        });
    }

    let observer;
    function close() {
        observer?.disconnect();
        observer = null;
    }

    // Touch and trackpads use native scrolling. Capture a mouse drag only
    // after it has moved far enough to distinguish it from a station click.
    function enablePan(view) {
        let start;
        view.onpointerdown = e => {
            if (e.pointerType !== 'mouse' || e.button !== 0 ||
                (view.scrollWidth <= view.clientWidth && view.scrollHeight <= view.clientHeight)) return;
            start = {x:e.clientX, y:e.clientY, left:view.scrollLeft, top:view.scrollTop};
        };
        view.onpointermove = e => {
            if (!start || !(e.buttons & 1)) return;
            const dx = start.x - e.clientX, dy = start.y - e.clientY;
            if (!view.hasPointerCapture(e.pointerId)) {
                if (Math.hypot(dx, dy) < 5) return;
                view.setPointerCapture(e.pointerId);
            }
            view.scrollTo(start.left + dx, start.top + dy);
        };
        view.onpointerup = view.onpointercancel = view.onlostpointercapture = () => { start = null; };
    }

    function mount(root, game) {
        const panel = root.querySelector('.ff');
        if (!panel) return;
        const capacity = sim.capacity(game);
        const products = game.products.filter(physical).map(p => ({category: p.category}));
        let plan = preset(products[0], capacity), selected = 0, columns = 0, zoom = 0;
        const view = panel.querySelector('.ff-viewport');
        const board = view.querySelector('.ff-board');
        const canvas = board.querySelector('canvas');
        const detail = panel.querySelector('.ff-detail');
        const nodes = [...board.querySelectorAll('button')];
        const [back, next] = panel.querySelectorAll('[data-step]');
        const [minus, fit, plus] = panel.querySelectorAll('[data-zoom]');
        const scales = [100, 125, 150, 175, 200];
        enablePan(view);

        function revealStation() {
            // Scroll only the map so the surrounding controls stay in place.
            const node = nodes[selected];
            if (node.offsetLeft < view.scrollLeft || node.offsetLeft + node.offsetWidth > view.scrollLeft + view.clientWidth) {
                view.scrollLeft = node.offsetLeft + (node.offsetWidth - view.clientWidth) / 2;
            }
            if (node.offsetTop < view.scrollTop || node.offsetTop + node.offsetHeight > view.scrollTop + view.clientHeight) {
                view.scrollTop = node.offsetTop + (node.offsetHeight - view.clientHeight) / 2;
            }
        }

        function showDetail() {
            if (!detail.clientWidth || panel.classList.contains('ff-list')) return;
            const point = positions(nodes.length, columns)[selected];
            FactoryArt.detail(canvas, detail, point);
        }

        function select(i) {
            selected = i;
            nodes.forEach((node, j) => node.setAttribute('aria-pressed', String(j === i)));
            const [title, info] = plan.stations[i];
            panel.querySelector('#floorInfo h3').textContent = title;
            panel.querySelector('#floorInfo p').textContent = info;
            back.disabled = i === 0;
            next.disabled = i === nodes.length - 1;
            revealStation();
            showDetail();
        }

        function paint() {
            const path = positions(nodes.length, columns);
            board.style.setProperty('--cols', columns);
            nodes.forEach((node, i) => {
                node.parentElement.style.gridArea = `${path[i].row + 1} / ${path[i].col + 1}`;
            });
            if (typeof FactoryArt === 'undefined' || !FactoryArt.draw(canvas, plan, path, columns)) {
                panel.classList.add('ff-list');
            }
        }

        function resize() {
            if (!panel.isConnected || !view.clientWidth) return;
            const across = view.clientWidth < 660 ? 2 : 5;
            if (columns !== across) {
                columns = across;
                paint();
            }
            revealStation();
            showDetail();
        }

        function magnify(delta) {
            zoom = delta ? Math.max(0, Math.min(scales.length - 1, zoom + delta)) : 0;
            const scale = scales[zoom] + '%';
            board.style.width = fit.textContent = scale;
            fit.setAttribute('aria-label', 'Reset zoom, currently ' + scale);
            minus.disabled = !zoom;
            plus.disabled = zoom === scales.length - 1;
            revealStation();
        }

        nodes.forEach((node, i) => {
            node.onclick = () => select(i);
            node.onkeydown = event => {
                const direction = {ArrowRight: [1,0], ArrowLeft: [-1,0], ArrowUp: [0,-1], ArrowDown: [0,1]}[event.key];
                if (!direction) return;
                event.preventDefault();
                const path = positions(nodes.length, panel.classList.contains('ff-list') ? 1 : columns);
                const to = path.findIndex(({col,row}) =>
                    col === path[i].col + direction[0] && row === path[i].row + direction[1]);
                if (to < 0) return;
                nodes[to].focus({preventScroll: true});
                select(to);
            };
        });
        back.onclick = () => select(selected - 1);
        next.onclick = () => select(selected + 1);
        minus.onclick = () => magnify(-1);
        fit.onclick = () => magnify(0);
        plus.onclick = () => magnify(1);
        const picker = panel.querySelector('#floorProduct');
        if (picker) picker.onchange = () => {
            plan = preset(products[picker.selectedIndex] || products[0], capacity);
            panel.querySelector('#floorTitle').textContent = plan.name + ' line';
            nodes.forEach((node, i) => node.querySelector('span span').textContent = plan.stations[i][0]);
            paint();
            select(0);
            magnify(0);
        };
        resize();
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(resize);
            observer.observe(view);
        }
    }

    return {available, preset, positions, page, mount, close};
})();
if (typeof module !== 'undefined') module.exports = FactoryFloor;
