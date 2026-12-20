'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Match = require('../match');
const start = () => Match.create(['Nova','Sky'],6,'abc12300');

test('multiplayer validates names, match lengths, budgets and whole turn values',()=>{
    for(const names of [[],['a'],['a',' A '],['','B'],['A','B','C','D','E']]) assert.equal(Match.create(names,6),null);
    assert.equal(Match.create(['A','B'],5),null);
    for(const order of [[19,100,0],[100,901,0],[20,1.2,0],[30,100,-1],[30,100,5001],[31,100],[NaN,10,0]]) {
        assert.equal(Match.submit(start(),order),null);
    }
    assert.equal(Match.valid({cash:299},[20,10,100]),false);
});

test('two devices agree on a shared market, simultaneous sales and remaining inventory',()=>{
    const first = Match.submit(start(),[45,300,0]);
    const next = Match.decode(Match.encode(first));
    const pending = Match.play(next);
    assert.equal(pending.turn,1);
    assert.equal(pending.history.length,0);
    assert.ok(pending.players.every(p=>p.cash===50000));
    const week = Match.submit(next,[45,300,0]);
    const state = Match.play(week);
    assert.deepEqual(Match.play(Match.decode(Match.encode(week))),state);
    assert.equal(state.round,2);
    for(const p of state.players) {
        assert.equal(p.cash,50000-300*20+250*45);
        assert.equal(p.stock,50);
        assert.equal(p.revenue,11250);
    }
    const boosted = Match.play(Match.submit(next,[45,500,1200]));
    assert.ok(boosted.history[0][0].sold<250);
    assert.ok(boosted.history[0][1].sold>250);
    assert.equal(Match.play(Match.submit(next,[40,500,0])).history[0][0].sold<250,true);
});

test('full multiplayer seasons reconcile cash and awards, including ties and no sales',()=>{
    for (const n of [2,3,4]) {
        const names = ['Nová / Ltd', "O'Brien", '試合 #2', '4 & More'].slice(0,n);
        let m = Match.create(names,24);
        for(let i=0; i<n*24; i++) {
            const order = [i%n === 0 ? 46 : 48, 275, 400];
            const next = Match.submit(m,order);
            assert.ok(next);
            m=Match.decode(Match.encode(next));
            assert.deepEqual(m,next);
        }
        const result = Match.play(m);
        assert.equal(result.complete,true);
        assert.ok(result.winners.length);
        assert.equal(result.history.length,24);
        assert.equal(Match.submit(m,[30,25,100]),null);
        assert.ok(Match.encode(m).length<1800);
        result.players.forEach((player,i) => {
            assert.equal(player.cash,50000+result.history.reduce((sum,week)=>sum+week[i].flow,0));
            assert.equal(player.stock,24*275-result.history.reduce((sum,week)=>sum+week[i].sold,0));
        });
    }
    let m=start();
    for (let i=0;i<12;i++) m=Match.submit(m,[20,0,0]);
    assert.deepEqual(Match.play(m).winners,m.names);
});

test('old, conflicting and malformed turn links never silently replace a saved match',()=>{
    const m=start(), next=Match.submit(m,[45,200,0]), alt=Match.submit(m,[46,200,0]);
    assert.equal(Match.compare(m,next),'next');
    assert.equal(Match.compare(next,m),'old');
    assert.equal(Match.compare(next,next),'same');
    assert.equal(Match.compare(next,alt),'conflict');
    assert.equal(Match.compare(next,{...next,id:'abcdefgh'}),'new');
    for(const code of ['','bad',null,Match.encode(next)+'%',Match.encode({...m,orders:[[1,0,999]]}),
        Match.encode({...m,orders:Array(13).fill([30,0,0])}),Match.encode({...m,orders:Array(4).fill([20,900,5000])}).replace('v1','v0')]) {
        assert.equal(Match.decode(code),null);
    }
});
