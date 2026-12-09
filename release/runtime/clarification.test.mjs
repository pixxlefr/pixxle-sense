/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {clarificationChoices} from '../../chat-clarification.mjs';
const result=(evidence)=>({status:'ambiguous',answer:'Please clarify.\n• First\n• Second',evidence:evidence.map(([source,subject,quote])=>({fact:{subject,evidence:{source,quote}}}))});
test('repeated headings produce distinct safe guide links instead of an unusable bullet list',()=>{
 const articles=[{id:'a',url:'https://example.test/help/business',text:'# Business support'},{id:'b',url:'https://example.test/help/business#overview',text:'# Business support'},{id:'c',url:'https://example.test/help/login',text:'# Business support'}];
 const panel=clarificationChoices(result([['a','Business support','Business support'],['b','Business support','Manage your business.'],['c','Business support','Business support']]),articles);
 assert.equal(panel.choices.length,0);assert.equal(panel.guides.length,2);
 assert.deepEqual(panel.guides.map(g=>g.url),['https://example.test/help/business','https://example.test/help/login']);
 assert.deepEqual(panel.guides[0].excerpts,['Manage your business.']);
});
test('distinct subjects retain radio questions and the corresponding source links',()=>{
 const panel=clarificationChoices(result([['a','Desktop login','One'],['b','Phone login','Two']]),[{id:'a',url:'/desktop',text:'# Desktop login'},{id:'b',url:'/phone',text:'# Phone login'}],'https://example.test/');
 assert.deepEqual(panel.choices.map(c=>c.question),['Desktop login','Phone login']);assert.equal(panel.guides.length,2);
});
test('clarification links reject executable URLs, credentials and missing source mappings',()=>{
 const evidence=result([['a','Same','One'],['b','Same','Two'],['c','Same','Three']]);
 assert.equal(clarificationChoices(evidence,[{id:'a',url:'javascript:alert(1)'},{id:'b',url:'https://user:password@example.test/'}]),undefined);
 assert.equal(clarificationChoices({...evidence,status:'answered'},[]),undefined);
});
