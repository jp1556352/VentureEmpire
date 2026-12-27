'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const floor = require('../factory-floor');
const sim = require('../simulation');

test('only known physical product categories get an illustrated line', () => {
    const stages = {
        Electronics: ['Circuit prep', 'Assembly'], Automotive: ['Forming', 'Assembly'],
        Clothing: ['Cutting', 'Stitching'], Accessories: ['Cutting', 'Fitting'],
        'Food & Drink': ['Mixing', 'Portioning'], Other: ['Processing', 'Assembly']
    };
    for (const category of Object.keys(sim.designs)) {
        const product = Object.freeze({category, active: false});
        const plan = floor.preset(product, 250);
        assert.equal(floor.available({products:[product]}), Object.hasOwn(stages, category));
        if (['Software','Services'].includes(category)) {
            assert.equal(plan, null);
            continue;
        }
        assert.deepEqual(plan.stations.map(([label])=>label), [
            'Delivery bay', 'Unloading', 'Materials', ...stages[category], 'Quality control',
            'Packing', 'Finished goods', 'Dispatch', 'Delivery truck'
        ]);
        assert.ok(plan.stations.every(([,info])=>info.length > 10));
    }
    for (const game of [null, {}, {products: false}, {products: []},
        {products: [null, {}, {category: 'constructor'}, {category: ['Other']}, {category: 'Unknown'}]}]) {
        assert.equal(floor.available(game), false);
    }
});

test('both floor layouts have ten distinct adjacent stations in production order', () => {
    for (const columns of [2,5]) {
        const positions = floor.positions(10, columns);
        assert.equal(new Set(positions.map(p => p.row + '-' + p.col)).size, 10);
        positions.forEach(({row,col},i) => {
            assert.ok(row >= 0 && row < 10 / columns && col >= 0 && col < columns);
            if (i) assert.equal(Math.abs(row-positions[i-1].row) + Math.abs(col-positions[i-1].col), 1);
        });
    }
});

test('rack detail follows local capacity with a fixed upper bound and no industrial data dependency', () => {
    const game = sim.migrate({industry:'Technology', cities:['Amesbury'], money:600000,
        products:[{name:'Phone', category:'Electronics'}], warehouses:2});
    assert.ok(sim.expand(game, 'Leeds'));
    const racks = () => floor.preset(game.products[0], sim.capacity(game)).racks;
    assert.equal(racks(),3);
    assert.ok(sim.swapLocation(game,'Leeds'));
    assert.equal(racks(),1);
    assert.ok(sim.growWarehouse(game));
    assert.equal(racks(),2);
    for (const size of [undefined, -1, NaN, Infinity]) assert.equal(floor.preset(game.products[0],size).racks,1);
    assert.equal(floor.preset(game.products[0],Number.MAX_SAFE_INTEGER).racks,3);
});
