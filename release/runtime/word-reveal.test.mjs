/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {startWordReveal} from './word-reveal.mjs';
function clock(){let id=0;const queue=new Map();return {schedule(fn){queue.set(++id,fn);return id;},cancel(id){queue.delete(id);},step(){const entry=queue.entries().next().value;if(entry){queue.delete(entry[0]);entry[1]();}},get pending(){return queue.size;}};}
const node=text=>({data:text,parentElement:{hidden:false}});
test('word reveal preserves Unicode and exact whitespace in every answer block',async()=>{
  const nodes=[node('Créer un compte'),node('  Bonjour,\nmonde !  '),node('日本語 العربية 🎉')],original=nodes.map(n=>n.data),timer=clock();
  const reveal=startWordReveal(nodes,timer);
  assert.equal(nodes[0].data,'Créer ');assert.equal(nodes[1].parentElement.hidden,true);
  while(timer.pending)timer.step();await reveal.finished;
  assert.deepEqual(nodes.map(n=>n.data),original);assert.ok(nodes.every(n=>!n.parentElement.hidden));
});
test('finish cancels outstanding work and reveals the complete response exactly once',async()=>{
  const nodes=[node('Un tutoriel long avec plusieurs étapes.'),node('Une suite.')],timer=clock();
  const reveal=startWordReveal(nodes,timer);assert.equal(timer.pending,1);
  reveal.finish();reveal.finish();await reveal.finished;
  assert.equal(timer.pending,0);assert.equal(nodes[0].data,'Un tutoriel long avec plusieurs étapes.');assert.equal(nodes[1].data,'Une suite.');
});
