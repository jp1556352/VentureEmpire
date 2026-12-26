'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup({permission={master_access:true,test_funds:true},saveOK=true}={}) {
    const source=fs.readFileSync(require.resolve('../script.js'),'utf8');
    const start=source.indexOf('let developerTestBackup = null;');
    assert.ok(start>=0);
    const context=vm.createContext({
        game:{name:'Solo',money:50000},
        location:{search:'',hash:'#dev-tools'},
        Multiplayer:{active:false},URLSearchParams,
        sim:{round:n=>Math.round(n*100)/100,migrate:x=>x},
        calls:[],saveCalls:0,saveOK,
        save(){context.saveCalls++;return context.saveOK;},navigate(){},
        testAuth:async()=>({getDeveloperPermissions:async ()=>{
            context.calls.push('verify');
            if (context.onAuthorize) context.onAuthorize();
            return permission;
        }})
    });
    vm.runInContext(source.slice(start).replace("await import('./developer-auth.js?v=3')",'await testAuth()'),context);
    return {context,grant:amount=>vm.runInContext('developerFunds('+amount+')',context)};
}
test('real cash implementation requests authorization, saves solo grants and restores backup',async()=>{
    const {context,grant}=setup();
    assert.equal(await grant(100000),150000);
    assert.equal(await grant(1000000),1150000);
    assert.equal(await grant(0),50000);
    assert.deepEqual(context.calls,['verify','verify','verify']);
    assert.equal(context.saveCalls,3);
    await assert.rejects(grant(0),/No test backup/);
});
test('real cash implementation fails closed on denied auth, invalid funds and multiplayer',async()=>{
    const denied=setup({permission:null});
    await assert.rejects(denied.grant(100000),/access denied/i);
    assert.equal(denied.context.game.money,50000);
    assert.equal(denied.context.saveCalls,0);
    const {context,grant}=setup();
    await assert.rejects(grant(1),/Invalid amount/);
    context.Multiplayer.active=true;
    await assert.rejects(grant(100000),/solo company/);
    context.Multiplayer.active=false;context.location.search='?coop=1';
    await assert.rejects(grant(100000),/solo company/);
    assert.equal(context.calls.length,0);
    assert.equal(context.saveCalls,0);
});
test('real cash implementation rechecks company and multiplayer after async authorization',async()=>{
    const {context,grant}=setup();
    context.onAuthorize=()=>{context.Multiplayer.active=true;};
    await assert.rejects(grant(100000),/solo company/);
    assert.equal(context.game.money,50000);
    assert.equal(context.saveCalls,0);
    context.Multiplayer.active=false;
    context.onAuthorize=()=>{context.game={name:'Other',money:123};};
    await assert.rejects(grant(100000),/solo company/);
    assert.equal(context.game.money,123);
    assert.equal(context.saveCalls,0);
});
test('failed saves restore balance and do not create a usable backup',async()=>{
    const {context,grant}=setup({saveOK:false});
    await assert.rejects(grant(100000),/save failed/i);
    assert.equal(context.game.money,50000);
    await assert.rejects(grant(0),/No test backup/);
});
