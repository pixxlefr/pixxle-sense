/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createConversation} from '../../src/semantic/conversation.ts';
const article=(id,title,body,lang='en',root=title)=>({id,url:`https://support.example.test/${id}`,language:lang,headingPath:[root,title],text:`# ${root} — ${title}\n${body}`});
for(const [lang,q,title,wrong,body,other] of [
 ['fr','Comment chercher un commerce ?','Rechercher un établissement','Rechercher un plat dans un établissement','1. Ouvrez la carte. 2. Recherchez un établissement.','1. Ouvrez le menu de cet établissement. 2. Recherchez un plat.'],
 ['en','How do I search for a business?','Search for a business','Search for a dish in a business','1. Open the map. 2. Search for a business.','1. Open the business menu. 2. Search for a dish.'],
 ['es','¿Cómo buscar un comercio?','Buscar un comercio','Buscar un plato en un comercio','1. Abra el mapa. 2. Busque un comercio.','1. Abra el menu del comercio. 2. Busque un plato.']
])test(`${lang}: governed object outranks an incidental location`,()=>{
 const rows=[article('wrong',wrong,other,lang),article('right','Steps',body,lang,title)];
 const r=createConversation(compileKnowledgePack(rows,lang)).ask(q);assert.equal(r.status,'answered',JSON.stringify(r));assert.equal(r.evidence[0].fact.evidence.source,'right');
 const missing=createConversation(compileKnowledgePack(rows,lang)).ask(q+' quantum');assert.equal(missing.status,'not_found');
});
test('a download follow-up stays with the active document and a new explicit app leaves it',()=>{
 const rows=[article('a','Create an Orion account','1. Open Orion. 2. Create an account.'),{...article('a-download','Download Orion','Install the free application from the store.'),url:'https://support.example.test/a'},article('b','Download Vega','Install the Vega application from the store.')];
 const bot=createConversation(compileKnowledgePack(rows,'en'));
 assert.equal(bot.ask('How do I create an Orion account?').status,'answered');
 const r=bot.ask('Where can I download this app?');assert.equal(r.status,'answered',JSON.stringify(r));assert.equal(r.evidence[0].fact.evidence.source,'a-download');
 assert.equal(bot.ask('How do I download Vega?').evidence[0].fact.evidence.source,'b');
 bot.reset();assert.notEqual(bot.ask('Where can I download this app?').status,'answered');
});
