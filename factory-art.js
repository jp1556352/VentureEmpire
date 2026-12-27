'use strict';

// Static, top-down illustration. Coordinates are in tile units and the only
// input is a preset. No clocks, business records, network assets or hit tests.
const FactoryArt = (() => {
    const width = 224, height = 240;
    const ink = '#0e1c24', steel = '#98b1ba', light = '#d1e3e6', teal = '#49d6c0';
    const orange = '#fbac48', yellow = '#ffd369', blue = '#70c8f5';
    const centre = ({row, col}) => [col * width + 112, row * height + 99];

    function draw(canvas, plan, path, columns) {
        const ctx = canvas.getContext?.('2d');
        if (!ctx) return false;
        const w = columns * width, h = Math.ceil(path.length / columns) * height;
        // A fixed upper bound regardless of stock, zoom, DPR or device width.
        canvas.width = w * 2;
        canvas.height = h * 2;
        ctx.scale(2, 2);
        ctx.lineJoin = 'round';

        function box(x, y, w, h, colour, radius = 0) {
            ctx.fillStyle = colour;
            if (!radius || !ctx.roundRect) return ctx.fillRect(x, y, w, h);
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, radius);
            ctx.fill();
        }
        function circle(x, y, r, colour) {
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        function stroke(points, size, colour, dash = []) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = size;
            ctx.setLineDash(dash);
            ctx.beginPath();
            for (const [x, y] of points) ctx.lineTo(x, y);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        function at(x, y, fn, angle = 0) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            fn();
            ctx.restore();
        }
        function finish(x, y, w, h, top, bottom, r = 3) {
            const g = ctx.createLinearGradient(x, y, x, y + h);
            g.addColorStop(0, top);
            g.addColorStop(1, bottom);
            box(x, y, w, h, g, r);
        }
        // Raised edges catch the overhead light. Shadows are fixed geometry.
        function raised(x, y, w, h, top = light, base = steel, r = 4) {
            box(x + 2, y + 5, w + 2, h + 2, '#0a141c75', r);
            box(x - 1, y - 1, w + 2, h + 4, ink, r);
            finish(x, y, w, h, top, base, r);
            box(x + 3, y + 1, w - 6, 1.5, '#ffffff55');
        }
        function stripes(x, y, n) {
            box(x, y, n * 8, 7, '#293238');
            for (let i = 0; i < n; i++) stroke([[x+i*8+2,y+6],[x+i*8+6,y+1]], 4, yellow);
        }
        function deck() {
            finish(0, 0, w, h, '#334850', '#20343d', 0);
            for (let x = 0; x <= w; x += 32) box(x, 0, 1, h, '#0d202942');
            for (let y = 0; y <= h; y += 32) box(0, y, w, 1, '#0d202942');
            for (let x = 0; x < w; x += 64) {
                for (let y = 0; y < h; y += 64) circle(x, y, 1.2, '#a3cbd337');
            }
            for (let y = 0; y <= h; y += height) {
                box(0, y-6, w, 12, '#162730');
                box(0, y-4, w, 1, '#5a737e');
                box(0, y+3, w, 1, '#42535d');
                for (let x = 32; x < w; x += 112) {
                    box(x, y-5, 15, 10, '#465c65', 1);
                    circle(x+7, y, 2.2, '#192e37');
                    box(x+32, y-2, 31, 4, '#9fefe3a8', 1);
                }
            }
            for (const {row, col} of path) at(...centre({row, col}), () => {
                // Painted corner markings leave the transport lanes unobstructed.
                for (const a of [-1,1]) for (const b of [-1,1]) {
                    stroke([[a*62,b*61],[a*77,b*61],[a*77,b*44]], 2, '#b8d7d591');
                }
                for (let x = -58; x <= 58; x += 116) {
                    box(x-11, -71, 22, 5, '#152732', 1);
                    for (let i = -9; i < 11; i += 4) box(x+i, -70, 1.5, 3, '#8199a4');
                }
            });
        }
        function route(from, to, belt) {
            const [x, y] = centre(from), [u, v] = centre(to);
            const side = from.col === 0 ? -1 : 1;
            const turn = x + side * 102;
            const points = y === v ? [[x,y],[u,v]] : [[x,y],[turn,y],[turn,v],[u,v]];
            if (belt) {
                stroke(points, 29, ink);
                stroke(points, 25, steel);
                stroke(points, 21, '#26363d');
                stroke(points, 17, '#526775', [3,4]);
            } else {
                stroke(points, 29, '#162830a0');
                stroke(points, 25, '#afc0bb', [11,7]);
                stroke(points, 22, '#283a41');
            }
            const angle = y !== v ? Math.PI / 2 : x < u ? 0 : Math.PI;
            at(y === v ? (u+x)/2 : turn, (y+v)/2, () => {
                box(-16,-10,32,20,ink,4);
                for (const dx of [-7,2]) stroke([[dx,-6],[dx+6,0],[dx,6]], 3, belt ? teal : yellow);
            }, angle);
        }
        function parcel(x, y, colour = '#d48b48') {
            raised(x-12,y-11,24,22,'#f6c783',colour,2);
            box(x-2,y-11,4,22,'#ffe5b1');
            box(x+4,y+2,6,5,'#fff7dc');
            box(x+5,y+4,4,1,'#634a3c');
        }
        function pallet(x, y) {
            raised(x-26,y-26,52,52,'#b58155','#785033',2);
            for (let d = -20; d <= 20; d+=8) box(x+d,y-26,3,52,'#4d3528');
            for (const a of [-12,12]) for (const b of [-12,12]) parcel(x+a,y+b);
        }
        function worker(x, y, angle) {
            at(x,y,() => {
                circle(2,4,12,'#10182086');
                box(-10,-6,20,15,'#253748',5);
                box(-11,-6,22,11,orange,4);
                for (const x of [-8,5]) {
                    box(x,-6,3,11,'#ffffbf');
                    box(x*1.45,-10,4,9,'#193345',2);
                }
                circle(0,0,8,ink);
                circle(0,-1,7,yellow);
                box(-7,-7,14,3,'#ffefae',2);
                box(-1,-5,2,10,'#fff3a6',1);
            },angle);
        }
        function lorry(outgoing) {
            const paint = outgoing ? ['#90e8ca','#249c94'] : ['#a8dfff','#3989c6'];
            box(-80,-50,160,100,'#1a2b3277',6);
            for (const y of [-44,42]) {
                box(-75,y,138,2,'#e1cc83');
                stripes(24,y-2,5);
            }
            for (const x of [-60,-28,33,50]) for (const y of [-31,22]) box(x,y,13,9,ink,2);
            raised(-70,-26,36,52,...paint,7);
            box(-65,-21,9,42,'#152637',3);
            box(-63,-19,2,35,'#619aaf');
            for (const y of [-21,16]) {
                box(-70,y,3,6,'#fff4b3',2);
                box(-53,y,13,5,ink,1);
            }
            raised(-29,-29,97,58,'#ebf3f3','#9eb5c1',4);
            for (let x = -22; x <= 62; x+=7) box(x,-24,2,48,'#708a9a55');
            box(63,-27,5,54,'#627e89');
            for (const y of [-24,17]) box(65,y,4,7,'#ff8054');
            box(-6,-12,49,24,paint[1],3);
            for (let x = 6; x <= 31; x+=11) {
                const direction = outgoing ? -1 : 1;
                stroke([[x-3*direction,-6],[x+3*direction,0],[x-3*direction,6]],3,'#f4fffa');
            }
        }
        function forklift() {
            pallet(42,3);
            at(-24,1,() => {
                for (const y of [-19,13]) {
                    box(-31,y,14,9,ink,2);
                    box(10,y,14,9,ink,2);
                }
                for (const y of [-11,8]) box(22,y,28,4,steel,1);
                raised(-36,-17,55,34,yellow,'#d8792b',8);
                raised(-19,-16,30,32,'#354950',ink,3);
                worker(-4,0,Math.PI/2);
                for (let y = -14; y < 18; y+=9) box(-20,y,30,3,'#526a73');
                raised(18,-22,8,44,steel,'#30414c',1);
                stripes(-35,-25,3);
            });
            worker(-25,42,0);
        }
        function racks(finished) {
            const n = finished ? plan.racks : 2;
            for (let slot = 0; slot < n; slot++) {
                const x = (slot-(n-1)/2)*46;
                raised(x-19,-48,38,95,'#4b626e','#253443',2);
                for (let row = -1; row <= 1; row++) {
                    const y = row*30;
                    if (finished) parcel(x,y);
                    else if (plan.category === 'Clothing' || plan.category === 'Food & Drink') {
                        for (const k of [-8,8]) {
                            circle(x+k,y,8,ink);
                            circle(x+k,y,7,k<0?orange:teal);
                            circle(x+k,y,3,light);
                        }
                    } else {
                        raised(x-13,y-11,26,21,'#7cc9ce','#478e9b',2);
                        for (let dy = -6; dy <= 6; dy+=4) box(x-10,y+dy,20,2,'#356574');
                    }
                    box(x-18,y+12,36,3,orange);
                }
                for (const dx of [-18,15]) box(x+dx,-48,3,95,steel);
            }
            if (n < 3) worker(59,28,-Math.PI/2);
        }
        function consoleBox(x, y) {
            raised(x,y,33,16,'#607985','#2b3a43',2);
            box(x+3,y+3,14,10,ink,1);
            for (let i = 0; i < 3; i++) box(x+5+i*4,y+9-i*2,2,3+i*2,teal);
            circle(x+22,y+8,2.5,yellow);
            circle(x+29,y+8,2.5,teal);
        }
        function arm(x, y, targetX, targetY, colour) {
            const elbow = x*.7, dy = y*.25;
            const links = [[x,y],[elbow,dy],[targetX,targetY]];
            circle(x,y,16,ink);
            circle(x,y,13,steel);
            stroke(links,15,ink);
            stroke(links,11,colour);
            stroke(links,3,'#ffffff88');
            for (const [a,b] of links) {
                circle(a,b,8,ink);
                circle(a,b,5,steel);
                circle(a,b,2,'#465967');
            }
            stroke([[targetX-6,targetY+9],[targetX-6,targetY+5],[targetX+6,targetY+5],[targetX+6,targetY+9]],3,light);
        }
        function workcell(assembly) {
            const category = plan.category;
            raised(-60,-48,120,92,'#7e9ba5','#405463',7);
            box(-52,-39,104,74,ink,5);
            box(-49,-35,98,65,'#2a404b',4);
            if (category === 'Food & Drink') {
                if (assembly) {
                    for (let x=-32;x<=32;x+=32) {
                        raised(x-10,-13,20,38,light,steel);
                        circle(x,1,9,'#2f505d');
                        circle(x,1,7,orange);
                        box(x-3,-24,6,19,light);
                    }
                    raised(-47,-31,94,12,teal,'#298e83');
                } else {
                    for (const x of [-24,24]) {
                        circle(x,-3,24,steel);
                        circle(x,-3,19,ink);
                        circle(x,-3,16,'#c47c3c');
                        for (let i=0;i<3;i++) at(x,-3,()=>box(-3,-14,6,16,light,2), i*2*Math.PI/3);
                        circle(x,-3,5,steel);
                    }
                    stroke([[-42,-21],[-42,-30],[43,-30],[43,-21]],5,light);
                }
            } else if (category === 'Clothing' || category === 'Accessories') {
                for (let x=-41; x<45; x+=10) box(x,-29,1,52,'#506872');
                box(-30,-24,67,47,'#91c3f3',2);
                stroke([[-22,17],[-22,-12],[-8,-19],[9,-12],[10,14],[-22,17]],2,'#285b86',[3,3]);
                raised(-47,-31,16,57,light,'#5a8ab1');
                if (assembly) {
                    raised(-3,-20,46,22,light,steel);
                    box(-7,-18,12,23,teal,3);
                    for (const x of [18,33]) circle(x,-9,5,ink);
                } else {
                    raised(1,-38,11,72,light,steel);
                    raised(-4,-4,21,16,yellow,orange);
                }
            } else if (assembly) {
                if (category === 'Automotive') {
                    for (const x of [-32,17]) for (const y of [-20,11]) box(x,y,14,9,ink);
                    raised(-39,-15,78,29,blue,'#3679c8',9);
                    box(-20,-12,36,23,'#19303c',5);
                    box(-13,-12,22,23,blue,4);
                } else {
                    raised(-22,-20,45,39,steel,'#547282');
                    box(-18,-15,36,29,'#18353c',2);
                    box(-14,-11,28,21,teal,2);
                }
                arm(-44,-35,-12,-15,orange);
                arm(45,26,24,1,orange);
            } else if (category === 'Electronics') {
                box(-39,-26,80,48,'#158876',3);
                for (let y = -19; y <= 19; y+=7) {
                    stroke([[-35,y],[24,y],[32,y-4]],1.5,'#79d5a7');
                    circle(-35,y,1.5,yellow);
                }
                for (const x of [-19,13]) raised(x-10,-13,19,21,'#536777',ink,2);
                raised(-52,-38,104,11,light,steel);
                box(-7,-27,14,28,teal);
                circle(0,0,8,light);
                circle(0,0,4,ink);
            } else {
                for (let y=-21;y<=24;y+=10) box(-45,y,90,4,'#627681');
                raised(-32,-24,64,40,light,steel);
                raised(-46,-32,92,18,yellow,orange);
                stripes(-39,-26,10);
                for (const x of [-39,34]) box(x,-17,5,44,steel);
            }
            consoleBox(-46,31);
            stripes(5,36,5);
            worker(69,30,-Math.PI/2);
        }
        function inspection() {
            raised(-49,-41,98,79);
            box(-42,-35,84,65,ink,4);
            for (let x = -36; x <= 36; x+=9) box(x,-30,4,54,'#526775');
            raised(-20,-19,40,36,'#93aeb8','#516d79');
            box(-14,-14,28,25,'#285358');
            stroke([[-9,-2],[-2,5],[11,-9]],4,'#97f7b0');
            for (const x of [-33,26]) raised(x,-37,8,71,teal,'#279c99',2);
            consoleBox(-16,-49);
            worker(-64,20,Math.PI/2);
        }
        function packing() {
            raised(-56,-40,112,82);
            box(-51,-28,102,56,ink,3);
            for (let x=-47; x<49;x+=8) box(x,-25,4,51,'#596d76');
            for (const x of [-37,0,37]) parcel(x,0);
            raised(-13,-43,26,83,yellow,orange);
            stripes(-8,-35,2);
            circle(0,0,10,ink);
            circle(0,0,6,steel);
            stripes(-8,26,2);
            consoleBox(19,30);
            worker(-36,47,0);
        }
        function dispatch() {
            box(-68,-50,134,98,'#1b2b35',5);
            for (const y of [-49,40]) stripes(-67,y,16);
            pallet(-30,-3);
            raised(9,-31,43,57,steel,'#415866');
            parcel(31,-8);
            box(15,12,31,5,light);
            worker(64,-10,-Math.PI/2);
        }
        deck();
        path.slice(1).forEach((end, i) => route(path[i], end, i >= 2 && i <= 6));
        const paint = [
            () => lorry(false), forklift, () => racks(false), () => workcell(false), () => workcell(true),
            inspection, packing, () => racks(true), dispatch, () => lorry(true)
        ];
        path.forEach((position, i) => at(...centre(position), paint[i]));
        return true;
    }

    // On wide displays reuse a crop of the drawing in the station inspector.
    function detail(canvas, target, point) {
        const [x,y] = centre(point);
        target.getContext?.('2d')?.drawImage(canvas, (x-88)*2, (y-70)*2, 352, 280, 0, 0, 352, 280);
    }
    return {draw, detail};
})();
