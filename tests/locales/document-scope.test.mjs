/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createConversation} from '../../src/semantic/conversation.ts';
import {extractStaticHtml} from '../../src/indexing/html.ts';
import {parseScopes,scopedIndexes} from '../../src/indexing/scopes.ts';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {fetchLocalizedIndex} from '../../release/runtime/localized-index.mjs';

const cases=[
 ['fr','Comment rechercher un établissement ?','Réponse courte','Touchez Rechercher pour afficher un lieu.','Étapes','1. Touchez Rechercher. 2. Choisissez un établissement.','Comment préparer un itinéraire ?','1. Ouvrez Atlas Guide. 2. Recherchez un lieu dans le départ de votre itinéraire.','Comment rechercher un lieu dans Atlas Guide ?','Comment rechercher un lieu quantique dans Atlas Guide ?'],
 ['en','How do I search for a business?','Short answer','Tap Search to display a place.','Steps','1. Tap Search. 2. Select a business.','How do I plan a route?','1. Open Atlas Guide. 2. Search for a place in your route start field.','How do I search for a place in Atlas Guide?','How do I search for a quantum place in Atlas Guide?'],
 ['es','¿Cómo buscar un comercio?','Respuesta breve','Pulse Buscar para mostrar un lugar.','Pasos','1. Pulse Buscar. 2. Seleccione un comercio.','¿Cómo preparar una ruta?','1. Abra Atlas Guide. 2. Busque un lugar en la salida de su ruta.','¿Cómo buscar un lugar en Atlas Guide?','¿Cómo buscar un lugar cuántico en Atlas Guide?'],
];
for(const [lang,title,short,summary,steps,procedure,other,route,question,unknown] of cases){
 test(`${lang}: document scope joins a facet across sections and prioritizes the named operation over incidental body words`,()=>{
  const html=`<html lang="${lang}"><main><h1>${title}</h1><h2>${short}</h2><p>${summary}</p><h2>${steps}</h2><p>${procedure}</p></main></html>`;
  const articles=[...extractStaticHtml(html,`https://docs.example/atlas-guide/${lang}/search`).articles,{id:'route',url:`https://docs.example/atlas-guide/${lang}/route`,language:lang,text:`# ${other}\n${route}`}];
  const bot=createConversation(compileKnowledgePack(articles,lang));const r=bot.ask(question);
  assert.equal(r.status,'answered',JSON.stringify(r));assert.equal(r.answer,procedure);assert.ok(r.evidence.every(e=>e.fact.evidence.source.includes('/search')));
  for(const {fact}of r.evidence){const a=articles.find(a=>a.id===fact.evidence.source);assert.equal(a.text.slice(fact.evidence.start,fact.evidence.end),fact.evidence.quote);}
  assert.equal(createConversation(compileKnowledgePack(articles,lang)).ask(unknown).status,'not_found');
 });
}
test('scope definitions reject traversal and retain explicit path boundaries',()=>{
 for(const value of ['../oops=/help','catalog=//host/path','catalog=/help/../private','catalog=/%2e%2e/private','catalog=/help?x=1'])assert.throws(()=>parseScopes([value]));
 const articles=[{id:'fr',url:'https://docs.example/fr/help',language:'fr',text:'# Créer un compte\nOuvrez le compte.'},{id:'en',url:'https://docs.example/en/help',language:'en',text:'# Create an account\nOpen the account.'},{id:'outside',url:'https://docs.example/fr/help-other',language:'fr',text:'# Autre\nContenu exclu.'}];
 const source={pack:compileKnowledgePack(articles),pages:articles.map(a=>({url:a.url,status:'indexed',articleIds:[a.id],links:[]})),format:'sense-site-index/1',createdAt:new Date().toISOString(),configuration:'test',startUrl:'https://docs.example/',stats:{},limits:{},warnings:[]};
 const group=scopedIndexes(source,articles,parseScopes(['catalog=/fr/help','catalog=/en/help']))[0];assert.deepEqual([...group.localized.indexes.keys()],['fr','en']);assert.equal(group.localized.indexes.get('fr').pack.articles.length,1);
 assert.throws(()=>scopedIndexes(source,articles,parseScopes(['empty=/missing'])),/no indexed content/);
});
test('shipped CLI writes root and scoped manifests, reports HTTP errors and preserves output on an empty scope',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'sense-scopes-'));const server=createServer((req,res)=>{
 if(req.url==='/robots.txt'){res.end('User-agent: *\nAllow: /');return;}
 if(req.url==='/missing'){res.writeHead(404);res.end('missing');return;}
 if(!['/fr/help','/en/help'].includes(req.url)){res.writeHead(404);res.end();return;}
 const lang=req.url.startsWith('/en')?'en':'fr';res.writeHead(200,{'content-type':'text/html'});res.end(`<html lang="${lang}"><main><h1>${lang==='fr'?'Créer un compte':'Create an account'}</h1><p>${lang==='fr'?'Ouvrez le compte.':'Open the account.'}</p><a href="/missing">Broken link</a></main></html>`);
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const root=`http://127.0.0.1:${server.address().port}`;
 const execute=args=>new Promise(resolve=>{const c=spawn(process.execPath,['releases/sense-1.0.0-beta.4/indexer/sense-index.mjs',...args]);let text='';c.stdout.on('data',b=>text+=b);c.stderr.on('data',b=>text+=b);c.on('close',code=>resolve({code,text}));});
 try{
 const result=await execute([root+'/fr/help','--url',root+'/en/help','--scope','catalog=/fr/help','--scope','catalog=/en/help','--no-sitemap','--delay-ms','0','--out',dir]);assert.equal(result.code,0,result.text);
 for(const path of ['languages.json','apps/catalog/languages.json']){const m=JSON.parse(await readFile(join(dir,path),'utf8'));for(const target of Object.values(m.indexes))assert.ok(JSON.parse(await readFile(resolve(dir,path,'..',target),'utf8')).pack.articles.length);}
 const report=JSON.parse(await readFile(join(dir,'crawl-report.json'),'utf8'));assert.equal(report.statuses.error,1);assert.match(report.failures[0].error,/404/);assert.match(result.text,/page\(s\) unavailable/);
 const before=await readFile(join(dir,'languages.json'),'utf8');const failed=await execute(['--from-index',join(dir,'capture.json'),'--scope','empty=/missing','--out',dir]);assert.equal(failed.code,1);assert.equal(await readFile(join(dir,'languages.json'),'utf8'),before);
 }finally{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
});
test('a missing index reports its path and status without silently changing corpus',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response('missing',{status:404});
 try{await assert.rejects(()=>fetchLocalizedIndex('/indexes/apps/catalog/languages.json','https://docs.example/','auto','en'),e=>e.code==='index_unavailable'&&e.status===404&&e.indexPath==='/indexes/apps/catalog/languages.json');}finally{globalThis.fetch=original;}
});
