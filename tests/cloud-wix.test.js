'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const context=vm.createContext({TextEncoder});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','cloud-saves.js'),'utf8')+';globalThis.service=CloudSaves.service;',context);
test('member-created businesses are separate and game state is exact',async()=>{
    const calls=[];
    const api={insertItem:async(collection,fields)=>{calls.push({collection,fields});return {_id:'id'+calls.length,...fields,savedAt:fields.savedAt.toISOString()};}};
    const saves=context.service(api);
    const state={name:'Alpha',week:4,locations:['London'],cash:123,otherLocations:{x:{amount:1}}};
    const a=await saves.create(state);
    const b=await saves.create({...state,name:'Beta'});
    assert.notEqual(a._id,b._id);
    assert.equal(calls[0].collection,'VenturelyBusinessSaves');
    assert.equal('_owner' in calls[0].fields,false);
    assert.equal(JSON.stringify(saves.unpack(a)),JSON.stringify(state));
});
test('update refuses a stale cloud business without overwriting anything',async()=>{
    let writes=0;
    const saves=context.service({getItemById:async()=>({_id:'1',savedAt:'newer'}),patchItemFields:async()=>{writes++;}});
    await assert.rejects(()=>saves.update({id:'1',stamp:'old'},{name:'Company',week:8}),/changed on another device/);
    assert.equal(writes,0);
});
test('update writes only the selected record',async()=>{
    const saves=context.service({getItemById:async()=>({_id:'2',savedAt:'same'}),patchItemFields:async(collection,id,fields)=>({_id:id,...fields,savedAt:fields.savedAt.toISOString()})});
    const item=await saves.update({id:'2',stamp:'same'},{name:'Selected',week:3});
    assert.equal(item._id,'2');assert.equal(item.gameWeek,3);
});
test('list loads multiple pages',async()=>{
    const saves=context.service({queryItems:async(collection,{skip})=>({items:[{_id:String(skip)}],hasNext:skip===0})});
    assert.equal((await saves.list()).length,2);
});
