/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {extractStaticHtml} from '../../src/indexing/html.ts';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createConversation} from '../../src/semantic/conversation.ts';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';
import {clarificationChoices} from '../../chat-clarification.mjs';

const source=(id,title,quote,lang='fr')=>({id,url:`https://support.example.test/${id}`,language:lang,headingPath:title.split(' — '),text:`# ${title}\n${quote}`});
const cases=[
 ['fr','Ajouter un établissement','Pour que votre établissement apparaisse sur la carte Atlas, il est indispensable de créer et valider votre fiche.','J’ai ajouté mon commerce hier, mais il n’apparaît toujours pas sur la carte. C’est normal ?'],
 ['en','Add a business','You must create your business and obtain approval before it appears on the map.','I added my business yesterday, but it does not appear on the map. Is that normal?'],
 ['es','Añadir un establecimiento','Debe crear y validar su establecimiento antes de que aparezca en el mapa.','He añadido mi establecimiento ayer, pero no aparece en el mapa. ¿Es normal?'],
];
test('related cards retain crawl discovery without becoming answer passages; ordinary asides remain',()=>{
 const page=extractStaticHtml('<html lang="fr"><main><h1>Guide</h1><p>Texte principal.</p><aside>Conservez votre reçu.</aside><section class="related-articles"><h2>À lire aussi</h2><article class="related-card"><h3>Autre guide</h3><p>Résumé tronqué…</p><a href="/original">Lire</a></article></section><h2>Précautions</h2><p>Ne partagez pas votre code.</p></main></html>','https://support.example.test/guide');
 const text=page.articles.map(a=>a.text).join('\n');
 assert.ok(page.links.includes('https://support.example.test/original'));
 assert.doesNotMatch(text,/Résumé tronqué|Autre guide/);assert.match(text,/Conservez votre reçu/);assert.match(text,/Ne partagez pas/);
});
for(const [lang,title,rule,question] of cases){
 test(`${lang}: legacy related teasers are excluded, all explicit validation choices preserve uncertainty`,()=>{
  const articles=[source('original',title,rule,lang),source('summary',`Support — ${lang==='fr'?'À lire aussi':lang==='en'?'Related articles':'Artículos relacionados'} — ${title}`,rule.slice(0,-12)+'…',lang)];
  for(let choice=0;choice<3;choice++){
   const session=createRelationalChatSession();assert.equal(session({type:'init',articles}).ok,true);
   const result=session({type:'ask',question}).value;assert.equal(result.status,'ambiguous',JSON.stringify(result));assert.equal(result.diagnostics.reasoning.outcome,'missing_condition');assert.ok(result.evidence.every(e=>e.fact.evidence.source==='original'));
   const panel=clarificationChoices(result,articles);assert.equal(panel.choices.length,3);assert.equal(panel.guides.length,1);
   const next=session({type:'ask',question:panel.choices[choice].question});assert.equal(next.ok,true);assert.equal(next.value.status,'answered',JSON.stringify(next));assert.ok(next.value.evidence.every(e=>e.fact.evidence.source==='original'));assert.doesNotMatch(next.value.answer,/72|24|48/);
   assert.notEqual(next.value.diagnostics.reasoning.outcome,'within_bound');assert.notEqual(next.value.diagnostics.reasoning.outcome,'beyond_bound');
  }
 });
}
test('different substantive rules remain a conflict, even when one quote is a prefix of another',()=>{
 const rule='Pour ajouter un établissement, il doit être validé avant d’apparaître sur la carte.';
 const bot=createConversation(compileKnowledgePack([source('a','Ajouter un établissement',rule),source('b','Ajouter un établissement',rule+' Un contrôle supplémentaire est nécessaire.')]));
 const result=bot.ask(cases[0][3]);assert.equal(result.diagnostics.reasoning.outcome,'conflicting_rules');assert.equal(result.evidence.length,2);assert.equal(result.clarification,undefined);
});
test('a new topic cannot inherit validation confirmation choices',()=>{
 const session=createRelationalChatSession();session({type:'init',articles:[source('a',cases[0][1],cases[0][2])]});session({type:'ask',question:cases[0][3]});
 const result=session({type:'ask',question:'Comment supprimer mon compte ?'}).value;assert.equal(result.clarification,undefined);assert.equal(result.diagnostics.situation,undefined);
});

test('validation choices for a numeric rule ask for the actual clock without looping on no confirmation',()=>{
 const articles=[source('a','Ajouter un établissement','Pour ajouter un établissement, il apparaît sur la carte dans 48 heures après validation.')];
 const outcomes=['missing_elapsed','missing_condition','missing_condition'];
 for(let i=0;i<3;i++){
  const bot=createConversation(compileKnowledgePack(articles));const first=bot.ask(cases[0][3]);
  assert.equal(first.clarification.choices.length,3);const next=bot.ask(first.clarification.choices[i].question);
  assert.equal(next.diagnostics.reasoning.outcome,outcomes[i]);assert.equal(next.status,i===0?'ambiguous':'answered');assert.equal(next.clarification,undefined);
 }
});

 test('English essential validation prerequisite is recognized without inventing a deadline',()=>{
 const articles=[source('guide','Add a business','For your business to appear on the map, it is essential to create and validate your profile.','en')];
 const bot=createConversation(compileKnowledgePack(articles,'en'));
 const result=bot.ask(cases[1][3]); assert.equal(result.status,'ambiguous');assert.equal(result.clarification.choices.length,3);
 const next=bot.ask(result.clarification.choices[1].question);assert.equal(next.status,'answered');assert.doesNotMatch(next.answer,/24|48|72/);
});
