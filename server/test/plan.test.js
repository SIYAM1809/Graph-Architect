const {test}=require('node:test');
const assert=require('node:assert/strict');
const append=require('../src/sockets/plan');

test('approval adds a complete graph once and never imports generated code',()=>{
  const state={nodes:[{id:'api',data:{code:'mine'}}],edges:[],revision:4};
  const change={baseRevision:4,nodes:[{id:'db',type:'custom',position:{x:0,y:1},data:{label:'Database',name:'Records',technology:'SQL',code:'generated'}}],edges:[{id:'call',source:'api',target:'db'}]};
  const before=structuredClone(state);
  assert.equal(append(state,{...change,edges:[...change.edges,{id:'bad',source:'db',target:'missing'}]}),false);
  assert.deepEqual(state,before);
  assert.equal(append(state,change),true);
  assert.equal(state.revision,5);
  assert.equal(state.nodes[0].data.code,'mine');
  assert.equal(state.nodes[1].data.code,'');
  assert.equal(append(state,change),false);
  assert.equal(append(state,{...change,baseRevision:5}),false);
  assert.equal(state.edges.length,1);
});
