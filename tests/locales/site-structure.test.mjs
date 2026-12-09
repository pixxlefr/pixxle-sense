/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSiteStructure,contextualSources} from '../../src/indexing/site-structure.ts';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createConversation} from '../../src/semantic/conversation.ts';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';
import {localizedIndexes} from '../../src/indexing/locales.ts';
import {loadSiteIndex} from '../../src/semantic/site-index.ts';
const origin='https://support.example.test';
const article=(id,path,title,body,language='fr')=>({id,url:origin+path,language,headingPath:[title],text:`# ${title}\n${body}`});
const cases=[
 ['fr','Comment créer un compte ?','Créer un compte','1. Ouvrez Réglages. 2. Créez votre compte.','1. Ouvrez Profil. 2. Créez votre compte.'],
 ['en','How do I create an account?','Create an account','1. Open Settings. 2. Create your account.','1. Open Profile. 2. Create your account.'],
 ['es','¿Cómo crear una cuenta?','Crear una cuenta','1. Abra Ajustes. 2. Cree su cuenta.','1. Abra Perfil. 2. Cree su cuenta.'],
];
for(const [lang,q,title,a,b] of cases)test(`${lang}: page preference resolves equal branch matches, without restricting other evidence`,()=>{
 const rows=[article('a',`/${lang}/apps/account`,title,a,lang),article('b',`/${lang}/software/account`,title,b,lang),article('cross',`/${lang}/shared/delete`,lang==='fr'?'Supprimer un compte':lang==='en'?'Delete an account':'Eliminar una cuenta',lang==='fr'?'1. Ouvrez Sécurité. 2. Supprimez votre compte.':lang==='en'?'1. Open Security. 2. Delete your account.':'1. Abra Seguridad. 2. Elimine su cuenta.',lang)];
 const pack=compileKnowledgePack(rows,lang);
 assert.equal(createConversation(pack).ask(q).status,'ambiguous');
 const bot=createConversation(pack,{pageUrl:origin+`/${lang}/apps/new-page`});const result=bot.ask(q);
 assert.equal(result.status,'answered',JSON.stringify(result));assert.equal(result.evidence[0].fact.evidence.source,'a');
 for(const e of result.evidence){const r=rows.find(a=>a.id===e.fact.evidence.source);assert.equal(r.text.slice(e.fact.evidence.start,e.fact.evidence.end),e.fact.evidence.quote);}
 const next=bot.ask(lang==='fr'?'Comment supprimer un compte ?':lang==='en'?'How do I delete an account?':'¿Cómo eliminar una cuenta?');assert.equal(next.status,'answered',JSON.stringify(next));assert.equal(next.evidence[0].fact.evidence.source,'cross');
 assert.equal(createConversation(pack,{pageUrl:'https://other.example.test/'+lang+'/apps/new-page'}).ask(q).status,'ambiguous');
 assert.equal(createConversation(pack,{pageUrl:origin+'/'}).ask(q).status,'ambiguous');
});
test('content-linked hubs connect documents outside their URL branch; paths respect segment boundaries',()=>{
 const rows=[article('hub','/categories/apps','Apps','Consultez les guides.'),article('a','/articles/account','Compte','Ouvrez votre compte.'),article('b','/apps-extra/other','Autre','Autre guide.')];
 rows[0].links=[{url:rows[1].url,title:'Compte',evidence:{source:'hub',start:0,end:0,quote:''}}];
 const structure=compileSiteStructure(rows);assert.deepEqual([...contextualSources(structure,origin+'/categories/apps')].sort(),['a','hub']);
 assert.equal(contextualSources(structure,origin+'/apps/new').size,0);
 const queryPages=compileSiteStructure([article('one','/page?id=1','Guide','Texte.'),article('two','/page?id=2','Guide','Texte.')]);assert.equal(queryPages.pages.length,2);
});
test('links repeated across most documents are not treated as specific hub relationships',()=>{
 const rows=Array.from({length:10},(_,i)=>article('a'+i,'/guides/'+i,'Guide','Texte.'));rows.push(article('shared','/global/account','Compte','Texte.'));
 for(const a of rows.slice(0,10))a.links=[{url:origin+'/global/account',title:'Compte',evidence:{source:a.id,start:0,end:0,quote:''}}];
 const structure=compileSiteStructure(rows);assert.ok(structure.pages.every(p=>!p.related.includes(origin+'/global/account')));
});
test('index partitions retain structure, legacy indexes rebuild it, and supplied metadata cannot inject sources',()=>{
 const rows=[article('fr','/fr/apps/create','Créer un compte','1. Ouvrez Réglages. 2. Créez votre compte.'),article('en','/en/apps/create','Create an account','1. Open Settings. 2. Create your account.','en')];
 const pages=rows.map(a=>({url:a.url,status:'indexed',articleIds:[a.id],links:[]}));
 const source={format:'sense-site-index/1',createdAt:new Date().toISOString(),startUrl:origin,configuration:'fixture',pack:compileKnowledgePack(rows),pages,stats:{pages:2},limits:{},warnings:[]};
 const indexes=localizedIndexes(source,rows).indexes;
 for(const [lang,index] of indexes){assert.equal(index.structure.pages.length,1);assert.equal(index.structure.pages[0].articleIds[0],lang);const {structure,...legacy}=index;assert.equal(loadSiteIndex(legacy).structure.pages.length,1);assert.equal(loadSiteIndex({...index,structure:{pages:[{url:'https://evil.test',articleIds:['evil']}]}}).structure.pages[0].articleIds[0],lang);}
});
test('worker protocol forwards page context; unknown terms stay unanswered and reset preserves page context',()=>{
 const rows=[article('a','/apps/account','Créer un compte','1. Ouvrez Réglages. 2. Créez votre compte.'),article('b','/software/account','Créer un compte','1. Ouvrez Profil. 2. Créez votre compte.')];
 const session=createRelationalChatSession();assert.equal(session({type:'init',articles:rows,pageUrl:origin+'/apps/new'}).ok,true);
 assert.equal(session({type:'ask',question:'Comment créer un compte ?'}).value.evidence[0].fact.evidence.source,'a');
 assert.equal(session({type:'ask',question:'Comment créer un compte quantique ?'}).value.status,'not_found');session({type:'reset'});
 assert.equal(session({type:'ask',question:'Comment créer un compte ?'}).value.evidence[0].fact.evidence.source,'a');
 session({type:'reset'});const moved=session({type:'ask',question:'Comment créer un compte ?',pageUrl:origin+'/software/new'}).value;assert.equal(moved.evidence[0].fact.evidence.source,'b');
});
