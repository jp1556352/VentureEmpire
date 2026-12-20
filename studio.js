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
            case "Tablet": return body("M63 15H177Q187 15 187 25V135Q187 145 177 145H63Q53 145 53 135V25Q53 15 63 15Z") + edge("M70 25H170V130H70Z");
            case "Monitor": return body("M30 20H210V116H132V138H165V146H75V138H108V116H30Z") + edge("M40 30H200V105H40Z");
            case "Television": return body("M20 25H220V130H190L200 145H180L170 130H70L60 145H40L50 130H20Z") + edge("M30 35H210V120H30Z");
            case "Keyboard": return body("M30 50H210L225 120H15Z") + edge("M40 65H200M35 80H205M30 95H210M75 110H165M60 60V100M90 60V100M120 60V100M150 60V100M180 60V100");
            case "Mouse": return body("M120 12Q164 12 164 65V105Q164 150 120 150Q76 150 76 105V65Q76 12 120 12Z") + edge("M120 15V65M105 50H135");
            case "Controller": return body("M70 42H170Q190 42 200 80L215 123Q220 150 195 140L155 105H85L45 140Q20 150 25 123L40 80Q50 42 70 42Z") + edge("M70 60V90M55 75H85M165 60V90M150 75H180");
            case "Camera": return body("M35 48H80L92 30H145L157 48H205V135H35Z") + edge("M120 60A30 30 0 1 1 119 60Z");
            case "Speaker": return body("M78 10H162V150H78Z") + edge("M120 30A18 18 0 1 1 119 30ZM120 85A27 27 0 1 1 119 85Z");
            case "Microphone": return body("M95 15Q120 0 145 15V78Q145 103 120 103Q95 103 95 78ZM83 65H90V82Q90 113 116 115V140H90V148H150V140H124V115Q150 113 150 82V65H157V82Q157 120 120 123Q83 120 83 82Z");
            case "Router": return body("M30 90H210V135H30ZM45 90V25H52V90ZM188 90V25H195V90Z") + edge("M45 110H55M65 110H75M85 110H95");
            case "USB drive": return body("M78 50H162V145H78ZM96 15H144V50H96Z");
            case "Printer": return body("M45 55H195V125H170V150H70V125H45ZM75 15H165V55H75Z") + edge("M75 90H165M85 135H155");
            case "Truck": return body("M15 35H140V112H15ZM140 60H183L220 92V112H140Z") + edge("M150 68H180L200 90H150Z") + [55,175].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Bus": return body("M15 35Q15 25 30 25H210Q225 25 225 40V120H15Z") + edge("M30 40H210V75H30ZM75 40V75M120 40V75M165 40V75") + [55,185].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Motorcycle": return body("M50 110L90 60H135L165 105H185L160 45H180V52H170L195 110H145L115 80H85L65 110Z") + [55,185].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Bicycle": return body("M45 112L85 55L130 112H45L95 70H165L190 112L165 45H185V50H173L198 112H190L160 78H100L135 112Z") + [45,195].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Scooter": return body("M50 115H155L175 35H200V42H183L165 125H50Z") + [55,160].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Tractor": return body("M25 75H85V25H145V70H205V115H25Z") + [65,185].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Caravan": return body("M20 35Q20 20 40 20H185Q205 20 205 45V120H20ZM205 110H230V117H205Z") + edge("M45 45H100V85H45ZM130 45H170V120H130Z") + [100].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Boat": return body("M15 95H225L195 140H50Z M110 15V90H55Z M118 25L185 90H118Z");
            case "Kayak": return body("M10 85Q120 40 230 85Q120 135 10 85Z") + edge("M120 65A25 20 0 1 1 119 65Z");
            case "Skateboard": return body("M15 75Q25 95 55 95H185Q215 95 225 75L220 100H20Z") + [55,185].map(x => `<circle cx="${x}" cy="120" r="18" fill="${ink}"/><circle cx="${x}" cy="120" r="8" fill="#99adba"/>`).join('');
            case "Jeans": return body("M75 15H165L175 150H130L120 65L110 150H65Z") + edge("M75 35H165M120 15V65");
            case "Shorts": return body("M70 30H170L180 115H130L120 75L110 115H60Z");
            case "Skirt": return body("M85 25H155L195 140H45Z");
            case "Dress": return body("M90 15L105 35H135L150 15L170 40L145 70L195 150H45L95 70L70 40Z");
            case "Coat": return body("M90 15L120 35L150 15L185 35L210 125L180 135L165 75L175 150H65L75 75L60 135L30 125L55 35Z") + edge("M120 35V150");
            case "Jacket": return body("M90 20L120 45L150 20L180 35L205 115L180 125L165 75V135H75V75L60 125L35 115L60 35Z") + edge("M120 45V135");
            case "Sweater": return body("M90 20Q120 40 150 20L180 35L205 125L180 135L165 75V145H75V75L60 135L35 125L60 35Z") + edge("M75 125H165");
            case "Socks": return body("M85 15H135V95L165 110Q180 135 150 145H85Q65 145 65 125L85 95Z");
            case "Gloves": return body("M80 145L65 85Q60 70 75 65L90 85V25Q100 10 110 25V65V15Q120 5 130 15V65V25Q140 10 150 25V70V40Q160 25 170 40V105L150 145Z");
            case "Sneakers": return body("M25 100L80 85L105 40H150L165 85L210 110Q225 135 205 145H35Q15 140 25 100Z") + edge("M30 125H210M105 55L145 70M100 70L150 85");
            case "Boots": return body("M80 15H150V95L205 115Q220 145 190 145H70V100Z") + edge("M75 130H205");
            case "Scarf": return body("M75 15H165V55H110V150H75ZM130 55H165V120H130Z");
            case "Mug": return body("M55 40H155V140H55ZM155 55H180Q210 55 210 85Q210 115 155 115V105Q195 105 195 85Q195 65 155 65Z") + edge("M65 55H145");
            case "Cup": return body("M65 35H175L155 145H85Z");
            case "Jar": return body("M75 35H165V145H75ZM70 15H170V35H70Z") + edge("M80 60H160");
            case "Pizza": return body("M120 15L220 140Q120 165 20 140Z") + edge("M120 50L125 55M85 95L90 100M150 110L155 115");
            case "Burger": return body("M35 65Q35 20 120 20Q205 20 205 65ZM30 75H210V95H30ZM35 105H205Q205 145 120 145Q35 145 35 105Z");
            case "Sandwich": return body("M30 120L120 20L210 120ZM30 130H210V145H30Z");
            case "Chocolate bar": return body("M65 10H175V150H65Z") + edge("M65 45H175M65 80H175M65 115H175M120 10V150");
            case "Ice cream": return body("M80 70Q45 25 100 15Q150 0 165 45Q180 65 160 80L120 150Z");
            case "Cake": return body("M35 70H205V145H35ZM105 25H115V70H105ZM135 35H145V70H135Z") + edge("M35 95H205M35 120H205");
            case "Bread": return body("M55 145V65Q30 10 120 10Q210 10 185 65V145Z");
            case "Apple": return body("M120 40Q60 10 55 75Q55 150 120 145Q185 150 185 75Q180 10 120 40ZM120 40Q115 10 150 10L140 30Z");
            case "Banana": return body("M40 35Q70 135 180 55L195 35Q220 100 160 135Q60 180 40 35Z");
            case "Game": return body("M40 30H200V135H40Z") + edge("M60 65V100M45 82H75M160 65L180 85M180 65L160 85");
            case "Dashboard": return body("M25 20H215V140H25Z") + edge("M40 40H100V75H40ZM115 40H200V75H115ZM40 90H200V125H40Z");
            case "Website": return body("M20 15H220V145H20Z") + edge("M20 35H220M40 55H110V120H40ZM130 55H200M130 75H200M130 95H200");
            case "Calendar": return body("M45 30H195V145H45ZM65 10H75V40H65ZM165 10H175V40H165Z") + edge("M45 55H195M65 80H175M65 105H175M95 60V135M145 60V135");
            case "Calculator": return body("M75 10H165V150H75Z") + edge("M85 20H155V55H85ZM85 75H155M85 95H155M85 115H155M105 65V140M135 65V140");
            case "Music player": return body("M65 10H175V150H65Z") + edge("M120 75A28 28 0 1 1 119 75ZM80 25H160V60H80Z");
            case "Chat app": return body("M35 25H205V110H105L65 145V110H35Z") + edge("M65 60H175M65 80H150");
            case "Video player": return body("M20 25H220V140H20Z") + edge("M100 55L155 85L100 115Z");
            case "Backpack": return body("M65 55Q65 15 120 15Q175 15 175 55L190 145H50Z") + edge("M75 90H165V135H75Z");
            case "Suitcase": return body("M40 45H200V145H40ZM90 45V15H150V45H140V25H100V45Z") + edge("M75 45V145M165 45V145");
            case "Wallet": return body("M35 45H205V130H35Z") + edge("M140 75H205V100H140Z");
            case "Glasses": return body("M20 60H105V110H20ZM135 60H220V110H135ZM105 70H135V80H105Z");
            case "Sunglasses": return body("M15 55H110L100 115H30ZM130 55H225L210 115H140ZM110 65H130V75H110Z");
            case "Ring": return body("M120 35A55 55 0 1 1 119 35ZM120 55A35 35 0 1 0 121 55Z");
            case "Necklace": return body("M45 20Q45 130 120 140Q195 130 195 20H185Q185 110 120 125Q55 110 55 20Z");
            case "Umbrella": return body("M15 75Q120 -40 225 75H125V130Q125 150 100 150V140Q115 140 115 130V75Z");
            case "Belt": return body("M20 60H220V100H20Z") + edge("M100 60H145V100H100Z");
            case "Earrings": return body("M75 20A30 30 0 1 1 74 20ZM75 35A15 15 0 1 0 76 35ZM165 20A30 30 0 1 1 164 20ZM165 35A15 15 0 1 0 166 35Z");
            case "Ticket": return body("M20 40H220V65Q190 80 220 95V120H20V95Q50 80 20 65Z") + edge("M165 45V115");
            case "Voucher": return body("M25 35H215V130H25Z") + edge("M40 55H200M40 105H200");
            case "Certificate": return body("M40 20H200V140H40Z") + edge("M65 45H175M65 65H175M65 85H140");
            case "Menu": return body("M55 10H185V150H55Z") + edge("M70 35H170M70 60H170M70 85H170M70 110H170");
            case "Brochure": return body("M25 20H215V145H25Z") + edge("M90 20V145M150 20V145");
            case "Business card": return body("M25 45H215V120H25Z") + edge("M45 65H110M45 85H180");
            case "Sofa": return body("M40 65V40Q40 25 60 25H180Q200 25 200 40V65H220V135H20V65Z") + edge("M40 65H200M40 100H200M120 65V100");
            case "Chair": return body("M75 15H165V90H185V110H165V150H155V110H85V150H75V110H55V90H75Z");
            case "Table": return body("M20 45H220V65H200V150H185V65H55V150H40V65H20Z");
            case "Bed": return body("M20 35H40V90H220V135H20ZM40 65H100V90H40Z") + edge("M40 110H220");
            case "Lamp": return body("M85 15H155L185 90H125V140H165V150H75V140H115V90H55Z");
            case "Vase": return body("M85 15H155L140 50Q190 100 160 145H80Q50 100 100 50Z");
            case "Plant pot": return body("M65 85H175L155 150H85ZM115 85V35Q70 45 65 10Q110 5 120 35Q135 0 175 10Q170 45 125 45V85Z");
            case "Book": return body("M35 20H205V145H35Z") + edge("M55 20V145M75 45H180");
            case "Notebook": return body("M55 15H185V150H55Z") + edge("M65 40H175M65 65H175M65 90H175M65 115H175");
            case "Pencil": return body("M105 15H135V120L120 150L105 120Z");
            case "Pen": return body("M110 10H130V130L120 150L110 130Z");
            case "Clock": return body("M120 10A70 70 0 1 1 119 10Z") + edge("M120 30V80L155 100");
            case "Mirror": return body("M120 10Q190 10 190 80Q190 150 120 150Q50 150 50 80Q50 10 120 10Z");
            case "Basket": return body("M35 65H205L180 145H60ZM75 65Q75 5 120 5Q165 5 165 65H155Q155 15 120 15Q85 15 85 65Z");
            case "Candle": return body("M85 55H155V150H85ZM120 10Q150 45 120 50Q90 45 120 10Z");
            case "Soap": return body("M35 50Q35 30 60 30H180Q205 30 205 50V120Q205 140 180 140H60Q35 140 35 120Z");
            case "Toothbrush": return body("M105 15H135V65H125V150H115V65H105Z") + edge("M105 25H135M105 35H135M105 45H135");
            case "Perfume": return body("M75 55H165V145H75ZM105 25H135V55H105ZM95 10H145V25H95Z");
            case "Pillow": return body("M35 35Q120 45 205 35Q195 85 205 135Q120 125 35 135Q45 85 35 35Z");
            case "Rug": return body("M20 35H220V135H20Z") + edge("M35 50H205V120H35Z");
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
                <input type="search" id="designSearch" placeholder="Search all product shapes" autocomplete="off">
                <small id="designSearchStatus" aria-live="polite"></small>
                <label for="designShape">Style</label>
                <select id="designShape">${choices(Object.values(sim.designs).flat(),d.shape)}</select>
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
            const styles = Object.values(sim.designs).flat();
            const matches = styles.filter(shape => shape.toLowerCase().includes(query));
            const current = select.value;
            const available = matches.length ? matches : styles;
            const chosen = available.includes(current) ? current : available[0];
            const markup = choices(available,chosen);
            if (select.innerHTML !== markup) select.innerHTML = markup;
            select.value = chosen;
            byId('designSearchStatus').textContent = matches.length ? matches.length + ' matching shapes' : 'No matching shapes';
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
