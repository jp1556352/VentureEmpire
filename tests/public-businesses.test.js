'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const sim=require('../simulation');
const P=require('../public-businesses');
const company=()=>sim.migrate({name:'<script>fictional</script>',description:'PRIVATE DESCRIPTION',industry:'Technology',cities:['London'],products:[{name:'Arc',category:'Electronics',price:20,unitCost:8,description:'PRIVATE PRODUCT DESCRIPTION'}],employees:[{name:'PRIVATE EMPLOYEE',role:'Operations'}]});
const item=()=>({_id:'private-test',payload:{json:JSON.stringify(company())},savedAt:'same',memberEmail:'secret@example.invalid'});
const publicCollection='VenturelyPublicBusinesses', privateCollection='VenturelyBusinessSaves';
function mock() {
    const publicRows=new Map(),privateRows=new Map(),calls=[];
    const a=item();privateRows.set(a._id,a);
    const api={
        async getItemById(c,id){return (c===publicCollection?publicRows:privateRows).get(id)||null;},
        async wixRequest(path,{body}){
            assert.equal(path,'/wix-data/v2/items');assert.equal(body.dataCollectionId,publicCollection);
            const {id,data}=body.dataItem;
            if(publicRows.has(id)) throw Error('duplicate');
            publicRows.set(id,{_id:id,...data});calls.push('create');
            return {dataItem:{id,data:{_id:id,...data}}};
        },
        async patchItemFields(c,id,fields){
            const m=c===publicCollection?publicRows:privateRows;
            if(!m.has(id)) throw Error('not found');
            const row={...m.get(id),...fields};m.set(id,row);calls.push(c);return row;
        },
        async removeItem(c,id){assert.equal(c,publicCollection);publicRows.delete(id);calls.push('remove');},
        async queryItems(c){assert.equal(c,publicCollection);return {items:[...publicRows.values()],hasNext:false};}
    };
    return {api,publicRows,privateRows,calls,a};
}
test('public snapshot uses an allowlist, excludes private descriptions, personal data and raw game state',()=>{
    const g=company(),before=JSON.stringify(g),s=P.snapshot(g,sim);
    const json=JSON.stringify(s);
    assert.doesNotMatch(json,/PRIVATE DESCRIPTION|PRIVATE PRODUCT DESCRIPTION|PRIVATE EMPLOYEE|secret@|payload|transactions|_owner/);
    assert.equal(s.summary.products,1); assert.equal(s.summary.employees,1);
    assert.equal(s.summary.value,sim.valueOfCompany(g));assert.equal(s.summary.cash,sim.totalCash(g));
    assert.equal(JSON.stringify(g),before);
});
test('private businesses do not publish on autosave; explicit publication and unpublication leave original payload unchanged',async()=>{
    const m=mock(),s=P.service(m.api,sim),raw=m.a.payload.json;
    assert.equal(await s.sync(m.a),false);
    assert.equal(m.publicRows.size,0);
    const published=await s.publish(m.a);
    assert.equal(m.publicRows.size,1);assert.equal(published.payload.json,raw);
    assert.equal(published.publicBusinessId,await P.publicId(m.a._id));
    const frozen=JSON.stringify(m.publicRows.get(published.publicBusinessId));
    const changed=company();changed.money+=5000;changed.name='Private changed name';
    const updated={...published,payload:{json:JSON.stringify(changed)}};
    await s.publish(updated);assert.equal(m.publicRows.size,1);
    assert.equal(await s.sync(updated),false);
    assert.equal(JSON.stringify(m.publicRows.get(published.publicBusinessId)),frozen);
    const hidden=await s.unpublish(published);assert.equal(hidden.publicBusinessId,'');assert.equal(hidden.payload.json,raw);
    assert.equal(m.publicRows.size,0);
    assert.equal(await s.sync(published),false);assert.equal(m.publicRows.size,0);
});
test('anonymous spectator markup escapes all names and contains no gameplay actions or editable controls',async()=>{
    const m=mock(),s=P.service(m.api,sim);
    const published=await s.publish(m.a);
    const profile=P.profile(await s.get(published.publicBusinessId));
    assert.match(profile,/Read only/);assert.match(profile,/&lt;script&gt;/);
    assert.doesNotMatch(profile,/<script>|data-action=|<input|<form|<textarea|<select|Advance week/);
    assert.equal(await s.get('../private'),null);
});
test('publication cleans up a new public item if linking to the private save fails',async()=>{
    const m=mock();const patch=m.api.patchItemFields;m.api.patchItemFields=async(c,...rest)=>{if(c===privateCollection)throw Error('denied');return patch(c,...rest);};
    await assert.rejects(P.service(m.api,sim).publish(m.a),/Could not link/);
    assert.equal(m.publicRows.size,0);
});
