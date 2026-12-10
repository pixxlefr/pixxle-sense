/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,readdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const root=resolve('releases/sense-1.0.0-beta.5');
const articles=[{id:'new',language:'fr',url:'https://help.example/dossier',text:'# Créer ou revendiquer un dossier\nPour que votre dossier apparaisse sur la carte, il est indispensable de créer et valider votre dossier.'}];
const question='J’ai créé mon dossier lundi, mais il n’apparaît toujours pas sur la carte.';
function check(result){
  assert.equal(result.status,'ambiguous');assert.match(result.answer,/confirmation de validation/);
  assert.equal(result.diagnostics.relational.training.independentValidation,false);
  assert.ok(result.evidence.length);
  for(const {fact} of result.evidence){const e=fact.evidence;assert.equal(articles.find(a=>a.id===e.source).text.slice(e.start,e.end),e.quote);}
}
test('portable shipped module includes the current analyzer and validates a published corpus',async()=>{
  const core=await import(`${root}/core/sense-core.js`);
  const pack=core.compileKnowledgePack(articles),contentCorpus=core.compileContentCorpus(articles);
  const chat=core.createConversation(pack,{contentCorpus});check(chat.ask(question));
  assert.match(chat.ask('Non, aucune confirmation.').answer,/Vous indiquez ne pas avoir reçu/);
  chat.reset();assert.equal(chat.ask('Non, je n’ai reçu aucune confirmation.').diagnostics.prerequisiteRecovery,undefined);
  assert.throws(()=>core.createConversation(pack,{contentCorpus:{...contentCorpus,statements:[]}}));
});
async function worker(path){
  let receive,response;
  const context=vm.createContext({URL,performance,self:{addEventListener(type,callback){assert.equal(type,'message');receive=callback;},postMessage(value){response=typeof value==='string'?JSON.parse(value):value;}}});
  vm.runInContext(await readFile(path,'utf8'),context);
  return request=>{receive({data:request});return response;};
}
test('web Worker and Capacitor Worker ship the same source-backed relational behavior',async()=>{
  const web=await readdir(`${root}/web/assets`),cap=await readdir(`${root}/capacitor/assets`);
  const w=await worker(`${root}/web/assets/${web.find(n=>n.startsWith('engine.worker-'))}`);
  assert.equal(w({id:1,type:'init',articles}).ok,true);check(w({id:2,type:'ask',question}).value);
  const c=await worker(`${root}/capacitor/assets/${cap.find(n=>n.startsWith('bridge.worker-'))}`);
  const call=(id,type,rest={})=>c(JSON.stringify({protocol:'sense-bridge/1',id,type,...rest}));
  assert.equal(call(1,'init',{corpus:{articles}}).ok,true);check(call(2,'ask',{question}).value);
  assert.equal(call(3,'init',{corpus:{pack:{}}}).ok,false);
  assert.equal(call(4,'ask',{question}).error.code,'NOT_INITIALIZED');
});
test('native Worker has no network or DOM dependency and accepts an enriched index',async()=>{
  const core=await import(`${root}/core/sense-core.js`),pack=core.compileKnowledgePack(articles);
  const index={format:'sense-site-index/1',createdAt:new Date().toISOString(),startUrl:'https://help.example/',configuration:'release-test',pack,pages:[],stats:{},limits:{},warnings:[],contentCorpus:core.compileContentCorpus(articles)};
  const w=await worker(`${root}/native/sense-worker.js`);
  const call=(id,type,rest={})=>w(JSON.stringify({protocol:'sense-bridge/1',id,type,...rest}));
  assert.equal(call(1,'init',{corpus:{index}}).ok,true);
  const r=call(2,'ask',{question});check(r.value);assert.equal(r.value.diagnostics.contentCorpus.origin,'published-index');
  assert.equal(call(3,'ask',{question:{script:'throw 1'}}).error.code,'INVALID_REQUEST');
  assert.equal(call(4,'init',{corpus:{index:{...index,contentCorpus:{...index.contentCorpus,statements:[]}}}}).ok,false);
  assert.equal(call(5,'ask',{question}).error.code,'NOT_INITIALIZED');
});
test('shipped core, web and native Workers preserve optional page preference and cross-section access',async()=>{
  const rows=[
    {id:'apps',url:'https://help.example/apps/account',language:'fr',text:'# Créer un compte\n1. Ouvrez Réglages. 2. Créez votre compte.'},
    {id:'software',url:'https://help.example/software/account',language:'fr',text:'# Créer un compte\n1. Ouvrez Profil. 2. Créez votre compte.'},
    {id:'shared',url:'https://help.example/shared/delete',language:'fr',text:'# Supprimer un compte\n1. Ouvrez Sécurité. 2. Supprimez votre compte.'},
  ];
  const pageUrl='https://help.example/apps/new',q='Comment créer un compte ?';
  const core=await import(`${root}/core/sense-core.js`),chat=core.createConversation(core.compileKnowledgePack(rows),{pageUrl});
  assert.equal(chat.ask(q).evidence[0].fact.evidence.source,'apps');
  assert.equal(chat.ask('Comment supprimer un compte ?').evidence[0].fact.evidence.source,'shared');
  const assets=await readdir(`${root}/web/assets`),web=await worker(`${root}/web/assets/${assets.find(n=>n.startsWith('engine.worker-'))}`);
  assert.equal(web({id:1,type:'init',articles:rows,pageUrl}).ok,true);
  assert.equal(web({id:2,type:'ask',question:q}).value.evidence[0].fact.evidence.source,'apps');
  web({id:3,type:'reset'});
  assert.equal(web({id:4,type:'ask',question:q,pageUrl:'https://help.example/software/new'}).value.evidence[0].fact.evidence.source,'software');
  const native=await worker(`${root}/native/sense-worker.js`);
  const call=(id,type,rest={})=>native(JSON.stringify({protocol:'sense-bridge/1',id,type,...rest}));
  assert.equal(call(1,'init',{corpus:{articles:rows},pageUrl}).ok,true);
  assert.equal(call(2,'ask',{question:q}).value.evidence[0].fact.evidence.source,'apps');
  assert.equal(call(3,'ask',{question:'Comment supprimer un compte ?'}).value.evidence[0].fact.evidence.source,'shared');
});
test('indexer is standalone and can enrich a saved capture offline',async()=>{
  const directory=await mkdtemp(`${tmpdir()}/sense-release-`);
  try{
    const core=await import(`${root}/core/sense-core.js`);
    const source={format:'sense-site-index/1',createdAt:new Date().toISOString(),startUrl:'https://help.example/',configuration:'verification-fixture',pack:core.compileKnowledgePack(articles),pages:[],stats:{},limits:{},warnings:[]};
    const input=`${directory}/capture.json`;await writeFile(input,JSON.stringify(source));
    execFileSync(process.execPath,[`${root}/indexer/sense-index.mjs`,'--from-index',input,'--out',`${directory}/output`]);
    const result=JSON.parse(await readFile(`${directory}/output/index.json`,'utf8'));
    assert.equal(result.contentCorpus.format,'sense-content-corpus/1');assert.equal(result.contentCorpus.stats.usablePrerequisites,1);
    const dependencies=(await readFile(`${root}/indexer/sense-index.mjs`,'utf8')).matchAll(/from\s+["']([^"']+)/g);
    for(const [,name] of dependencies)assert.ok(name.startsWith('node:'),name);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('release manifest matches all listed files, native assets and WordPress zip',async()=>{
  const manifest=JSON.parse(await readFile(`${root}/MANIFEST.json`,'utf8'));
  for(const f of manifest.files){const bytes=await readFile(`${root}/${f.path}`);assert.equal(bytes.length,f.bytes,f.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256,f.path);}
  assert.ok(manifest.files.some(f=>f.path==='wordpress/sense-local-1.0.0-beta.5.zip'));
  assert.ok(!manifest.files.some(f=>/\.build|local\.properties|data\/sealed|public\/site-index|collection\.json/.test(f.path)));
  const native=await readFile(`${root}/native/sense-worker.js`);
  for(const file of ['swift/Sources/SenseKit/Resources/sense-worker.js','kotlin/src/main/assets/sense/sense-worker.js'])assert.deepEqual(await readFile(`${root}/${file}`),native);
  if(manifest.files.some(f=>f.path==='kotlin/sense-android-release.aar'))assert.deepEqual(execFileSync('unzip',['-p',`${root}/kotlin/sense-android-release.aar`,'assets/sense/sense-worker.js']),native);
  execFileSync('unzip',['-tq',`${root}/wordpress/sense-local-1.0.0-beta.5.zip`]);
  execFileSync('unzip',['-tq',`${root}.zip`]);
});
test('experience 1 frozen files remain byte-identical',{skip:existsSync('experiments/comprehension-lab/results/freeze.json')?false:'Private historical archive is not included in the public repository'},async()=>{
  const base=resolve('experiments/comprehension-lab'),freeze=JSON.parse(await readFile(`${base}/results/freeze.json`,'utf8'));
  for(const [file,hash] of Object.entries(freeze.hashes))assert.equal(createHash('sha256').update(await readFile(resolve(base,file))).digest('hex'),hash,file);
});
test('shipped web and WordPress widgets include clarification controls and resolve each documented choice',async()=>{
  for(const path of ['web/sense-embed.js','wordpress/sense-local/assets/sense-embed.js']){
    const code=await readFile(`${root}/${path}`,'utf8');
    assert.ok(code.includes('Afficher la réponse'),path);assert.ok(code.includes('sense-clarification-options'),path);
  }
  const {clarificationChoices}=await import('../chat-clarification.mjs');
  const core=await import(`${root}/core/sense-core.js`);
  const articles=[{id:'desktop',language:'fr',text:'# Connexion sur ordinateur\nPour vous connecter sur ordinateur, cliquez sur Connexion puis scannez le QR code avec votre téléphone.'},{id:'phone',language:'fr',text:'# Connexion sur téléphone\nPour vous connecter sur téléphone, ouvrez l’application puis saisissez le code de connexion.'}];
  for(const index of [0,1]){
    const chat=core.createConversation(core.compileKnowledgePack(articles));
    const result=chat.ask('Comment me connecter ?'),panel=clarificationChoices(result);
    assert.equal(panel.choices.length,2);
    const answer=chat.ask(panel.choices[index].question);
    assert.equal(answer.status,'answered');assert.equal(answer.evidence[0].fact.subject,result.evidence[index].fact.subject);
  }
});
test('branding options are shipped to the web and WordPress with the locale-aware runtime',async()=>{
  for(const path of ['web/sense-embed.js','wordpress/sense-local/assets/sense-embed.js']){
    const code=await readFile(`${root}/${path}`,'utf8');assert.ok(code.includes('Pixxle Sense')&&code.includes('https://www.pixxle.io/')&&code.includes('getFullYear')&&code.includes('Pixxle')&&code.includes('sense-publisher'));assert.ok(code.includes('data-sense-theme'));assert.ok(code.includes('sense-logo'));
  }
  const bootstrap=await readFile(`${root}/wordpress/sense-local/assets/bootstrap.js`,'utf8');
  for(const key of ['logoUrl','logoAlt','subtitle','brandingText','brandingUrl','showBranding','accentColor','theme','welcomeMessage','placeholder'])assert.ok(bootstrap.includes(key),key);
});
