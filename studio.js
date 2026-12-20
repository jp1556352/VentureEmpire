'use strict';

// All artwork is drawn from a small fixed palette of shapes. Player text
// appears only as escaped labels, never inside an SVG path or paint reference.
const Studio = (() => {
    const colours = ['#a3e635','#3bdac5','#4b9bff','#b597ff','#fd728a','#ffa94e','#f1f4fa','#38475e'];
    const rect = (x,y,w,h,r,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
    const line = (path,fill='none',stroke='none',width=2) => `<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
    const ink = '#15212d', light = '#e7eefb';
    function silhouette(shape, paint) {
        const body = path => line(path,paint,'#ffffff44');
        const edge = path => line(path,'none',ink,4);
        switch (shape) {
            case 'Phone':
                return rect(82,8,76,142,15,ink) + rect(85,11,70,136,12,paint) + rect(105,16,30,7,5,ink) + rect(102,139,36,3,2,light);
            case 'Laptop': case 'Desktop app':
                return rect(40,19,160,110,9,'#667583') + rect(44,23,152,102,6,ink) + rect(49,28,142,91,3,paint) +
                    (shape === 'Laptop' ? body('M40 127H200L221 139Q221 145 206 145H34Q19 145 19 139Z') + edge('M101 132H139')
                    : line('M105 129H135L140 141H158V146H82V141H100Z',light));
            case 'Headphones':
                return line('M55 100V84C55 -3 185 -3 185 84V100','none','#abb7c8',11) +
                    line('M60 56C78 0 162 0 180 56','none',paint,16) +
                    [36,164].map(x => rect(x,76,40,57,17,paint) + rect(x < 100 ? x+25 : x,70,17,69,8,ink)).join('');
            case 'Sport': case 'Van': case 'SUV': {
                const van = shape === 'Van', roof = shape === 'Sport' ? 51 : 30;
                return body(`M17 113V${van ? 39 : 76}Q17 ${van ? 27 : 69} 30 ${van ? 27 : 69}L${van ? 128 : 64} ${van ? 27 : roof}H149L184 68L213 76Q222 78 222 115H18Z`) +
                    line(`M117 ${roof+7}H146L173 68H117ZM109 ${roof+7}H68L49 68H109Z`,ink) +
                    rect(202,82,18,6,3,light) + [60,179].map(x => `<circle cx="${x}" cy="114" r="21" fill="${ink}"/><circle cx="${x}" cy="114" r="11" fill="#99adba"/><circle cx="${x}" cy="114" r="5" fill="${ink}"/>`).join('');
            }
            case 'T-shirt': case 'Hoodie': case 'Vest': {
                const vest = shape === 'Vest', hood = shape === 'Hoodie';
                return (hood ? body('M82 50Q63 4 120 4Q177 4 158 50Z') : '') +
                    body(`M96 24Q120 49 144 24L${vest ? '168 32Q155 69 171 76' : hood ? '177 37L210 128L182 137L167 72' : '176 36L205 71L179 88L166 72'}L167 146H73L74 72${vest ? 'Q85 69 72 32' : hood ? 'L58 137L30 128L63 37' : 'L61 88L35 71L64 36'}Z`) +
                    (hood ? edge('M108 36V66M132 36V66M96 110H144L155 133H85Z') : edge('M97 27Q120 52 143 27'));
            }
            case 'Bottle':
                return body('M103 24H137V41Q155 55 155 65V139Q155 149 143 149H97Q85 149 85 139V65Q85 55 103 41Z') + rect(101,10,38,17,4,ink);
            case 'Can': case 'Tube':
                return rect(81,21,78,123,13,paint) + rect(82,16,76,9,4,'#a8b9ca') + rect(83,139,74,7,4,light) +
                    (shape === 'Tube' ? rect(80,12,80,25,5,ink) : '');
            case 'Carton':
                return body('M68 51L91 15H149L172 51V146H68Z') + line('M68 51L91 15H149L172 51Z','#ffffff55') + edge('M90 15H150');
            case 'Mobile app':
                return rect(56,15,128,128,29,paint) + line('M85 49H100L120 82L140 49H155L120 103Z',ink);
            case 'Web app':
                return rect(27,22,186,117,10,paint) + rect(27,22,186,20,8,ink) + rect(40,30,28,5,2,light) + rect(85,30,115,5,2,'#566372');
            case 'Watch':
                return rect(95,3,50,154,9,paint) + rect(75,36,90,88,20,ink) + rect(80,41,80,78,15,paint) + edge('M120 49V71L140 57');
            case 'Bag':
                return line('M87 76V45Q87 14 120 14Q153 14 153 45V76','none',ink,11) + body('M58 55H182L195 145H45Z');
            case 'Cap':
                return body('M44 105V91Q44 29 112 29Q177 29 177 101L215 122Q179 132 147 111Z') + edge('M48 104L177 101M112 29Q141 37 141 101');
            case 'Membership': case 'Booking': case 'Gift card':
                return rect(33,29,174,104,12,paint) + (shape === 'Booking' ?
                    edge('M66 22V45M174 22V45M33 56H207') : shape === 'Membership' ?
                    rect(45,47,30,21,5,'#ffc270') + rect(46,109,81,7,3,ink) :
                    rect(33,53,174,11,0,light) + rect(72,29,11,104,0,light));
            case 'Pouch':
                return body('M62 17H178L173 41L184 142Q120 156 56 142L67 41Z') + edge('M66 31H174');
            default:
                return body('M51 42L91 15H189V118L151 146H51Z') + line('M151 42L189 15V118L151 146Z','#0004') + line('M51 42L91 15H189L151 42Z','#fff4');
        }
    }

    function preview(category, design, key) {
        const d = sim.appearance(category, design);
        const fill = 'finish-' + key;
        const pattern = {
            Plain: '', Stripes: '<path d="M0 3H16" stroke="#fff6" stroke-width="5"/>',
            Dots: '<circle cx="5" cy="5" r="3" fill="#10151e66"/>',
            'Two tone': '<path d="M0 0H120L70 160H0Z" fill="#0005"/>'
        }[d.pattern];
        const size = d.pattern === 'Two tone' ? 240 : 16;
        const x = d.shape === 'Box' ? 101 : 120;
        const y = {Headphones:21, 'Mobile app':119, Sport:89, Van:89, SUV:89}[d.shape] || 87;
        const width = Math.min(d.shape === 'Bottle' ? 64 : 72, Math.max(24,d.label.length * 5 + 10));
        return `<svg class="product-art" role="img" aria-label="${esc(d.shape)} · ${d.colour} · ${esc(d.pattern)}" viewBox="0 0 240 165">
            <defs><pattern id="${fill}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${d.pattern === 'Stripes' ? -35 : 0})">
                <rect width="100%" height="100%" fill="${d.colour}"/>${pattern}</pattern></defs>
            <ellipse cx="120" cy="152" rx="78" ry="6" fill="#0005"/>
            ${silhouette(d.shape,'url(#' + fill + ')')}
            ${d.label ? rect(x-width/2,y-9,width,17,4,ink) + `<text text-anchor="middle" x="${x}" y="${y+3}" font-size="8" fill="white" font-family="monospace">${esc(d.label)}</text>` : ''}
        </svg>`;
    }

    const fields = category => sim.specifications[Object.hasOwn(sim.designs, category) ? category : 'Other'];
    const choices = (items,current) => items.map(item => `<option${item === current ? ' selected' : ''}>${esc(item)}</option>`).join('');
    function editor(category, design) {
        const d = sim.appearance(category,design);
        return `<div class="design-workbench">
            <div id="designPreview">${preview(category,d,'editor')}</div>
            <div class="design-tools">
                <label for="designSearch">Search product shapes</label>
                <input type="search" id="designSearch" placeholder="Search shapes in this category" autocomplete="off">
                <small id="designSearchStatus" aria-live="polite"></small>
                <label for="designShape">Style</label>
                <select id="designShape">${choices(Object.hasOwn(sim.designs,category) ? sim.designs[category] : sim.designs.Other,d.shape)}</select>
                <label for="designPattern">Finish</label>
                <select id="designPattern">${choices(sim.patterns,d.pattern)}</select>
                <label for="designColour">Colour</label>
                <div class="paint-row">${colours.map(hex => `<button type="button" aria-label="Use ${hex}" aria-pressed="${hex === d.colour}" data-action="paint" data-id="${hex}" style="background:${hex}"></button>`).join('')}
                    <input type="color" id="designColour" value="${d.colour}" title="Custom colour"></div>
            </div>
        </div>
        <label for="designLabel">Label on product (optional)</label>
        <input id="designLabel" maxlength="12" value="${esc(d.label)}" placeholder="Your brand or initials">
        <div class="form-grid city-grid">${fields(category).map((field,i) => `<div><label for="spec${i}">${field} (optional)</label>
            <input id="spec${i}" maxlength="40" value="${esc(d.specs[i])}"></div>`).join('')}</div>`;
    }

    function read() {
        return { shape: value('designShape'), colour: value('designColour'), pattern: value('designPattern'),
            label: value('designLabel'), specs:[value('spec0'),value('spec1')] };
    }
    function update(category) {
        const search = byId('designSearch');
        const select = byId('designShape');
        if (search && select) {
            const query = search.value.trim().toLowerCase();
            const styles = Object.hasOwn(sim.designs,category) ? sim.designs[category] : sim.designs.Other;
            const matches = styles.filter(shape => shape.toLowerCase().includes(query));
            const current = select.value;
            const available = matches.length ? matches : styles;
            const chosen = available.includes(current) ? current : available[0];
            const markup = choices(available,chosen);
            if (select.innerHTML !== markup) select.innerHTML = markup;
            select.value = chosen;
            byId('designSearchStatus').textContent = matches.length ? matches.length + ' matching shapes' : 'No matching shapes in this category';
        }
        const d = read();
        byId('designPreview').innerHTML = preview(category,d,'editor');
        for (const chip of document.querySelectorAll('[data-action="paint"]')) chip.setAttribute('aria-pressed',String(chip.dataset.id === d.colour));
    }
    function paint(button, category) {
        byId('designColour').value = button.dataset.id;
        update(category);
    }
    function edit(p) {
        dialog.className = 'studio-dialog';
        dialog.innerHTML = `<form class="setup-panel"><h2 id="dialogTitle">Design ${esc(p.name)}</h2>
            ${editor(p.category,p.design)}
            <div class="button-row"><button>Save design</button><button class="secondary-button" type="button" id="cancel">Cancel</button></div></form>`;
        const form = dialog.querySelector('form');
        form.oninput = () => update(p.category);
        form.onclick = e => {
            const chip = e.target.closest('[data-action="paint"]');
            if (chip) paint(chip, p.category);
        };
        byId('cancel').onclick = () => dialog.close();
        form.onsubmit = e => {
            e.preventDefault();
            if (sim.redesign(game,p,read())) finish('products','Design updated for ' + p.name + '.');
        };
        dialog.showModal();
    }
    return {fields, preview, editor, read, update, paint, edit};
})();
