import { test } from 'node:test';
import assert from 'node:assert/strict';
import {context,materialize,starter,validate} from '../src/utils/plan.ts';

const graph={nodes:[{id:'root',position:{x:5,y:1},data:{label:'API',code:'private snippet'}}],edges:[]};
test('context omits snippets and cache links to the existing API',()=>{
  assert.ok(!JSON.stringify(context(graph)).includes('private snippet'));
  const proposal=starter('Add a Redis cache',graph);
  const patch=materialize(proposal,graph);
  assert.equal(patch.edges[0].source,'root');
  assert.equal(patch.edges[0].target,patch.nodes[0].id);
  assert.ok(patch.nodes[0].position.x>graph.nodes[0].position.x);
  assert.equal(graph.nodes.length,1);
});
test('templates cover supported requests and decline unrelated text',()=>{
  assert.equal(starter('online shop',graph).components.length,6);
  assert.equal(starter('three-tier web app',graph).components.length,3);
  assert.equal(starter('add a queue',graph).links.length,2);
  assert.equal(starter('draw a telescope',graph),null);
});
test('invalid, oversized and duplicate additions are rejected',()=>{
  const p=starter('Add cache',graph);
  for(const links of [[],[['n0','n0']],[['e0','n1']],[...p.links,...p.links]]){
    assert.throws(()=>validate({...p,links},graph));
  }
  assert.throws(()=>validate({...p,components:Array(17).fill(p.components[0])},graph));
  assert.throws(()=>validate({...p,risk:42},graph));
});

test('guided templates work on empty canvases',()=>{
 for(const [request,count] of [['food delivery',5],['appointment booking',4]]){
 const empty={nodes:[],edges:[]};
 const plan=starter(request,empty);
 assert.equal(materialize(plan,empty).nodes.length,count);
 }
});
