/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {extractMultilingualHtml} from '../../src/indexing/multilingual-html.ts';
import {interfaceMessages} from '../../release/runtime/messages.mjs';
const root=resolve(process.env.SENSE_RELEASE_ROOT||'releases/sense-1.0.0-beta.5');
const execute=args=>new Promise(resolve=>{const p=spawn(process.execPath,[join(root,'indexer/sense-index.mjs'),...args]);let text='';p.stdout.on('data',b=>text+=b);p.stderr.on('data',b=>text+=b);p.on('close',code=>resolve({code,text}));});
const rows={fr:{title:'Créer un compte',body:'Pour créer un compte, ouvrez l’application et cliquez sur Créer un compte.',question:'Comment créer un compte ?',follow:'Et pour créer le compte ?',word:'Créer un compte',clarify:'Sur quel sujet'},en:{title:'Create an account',body:'To create an account, open the application and select Create account.',question:'How do I create an account?',follow:'And how do I create the account?',word:'Create account',clarify:'What would'},es:{title:'Crear una cuenta',body:'Para crear una cuenta, abra la aplicación y pulse Crear cuenta.',question:'¿Cómo crear una cuenta?',follow:'¿Y cómo crear la cuenta?',word:'Crear cuenta',clarify:'¿Sobre qué'}};
async function worker(path){
 let receive,response;
 const context=vm.createContext({URL,performance,self:{addEventListener(type,callback){assert.equal(type,'message');receive=callback;},postMessage(value){response=typeof value==='string'?JSON.parse(value):value;}}});
 vm.runInContext(await readFile(path,'utf8'),context);
 return request=>{receive({data:request});return response;};
}
test('hreflang metadata is normalized, self hints are fallback only, fake script tags and nofollow are ignored',()=>{
 const base='https://example.test/es';
 const html='<html><head><link rel="alternate" hreflang="ES-es" href="/es"><link REL="ALTERNATE" hreflang="en-GB" href="/en"><script>const x=`<link rel="alternate" hreflang="fr" href="/fake">`</script><link rel="alternate nofollow" hreflang="fr" href="/private"><link rel="alternate" hreflang="../../bad" href="/bad"></head><body><main><h1>Cuenta</h1><p>Abra la aplicación.</p></main></body></html>';
 const r=extractMultilingualHtml(html,base);assert.equal(r.language,'es');assert.ok(r.articles.every(a=>a.language==='es'));assert.deepEqual(r.links,['https://example.test/es','https://example.test/en']);
 assert.equal(extractMultilingualHtml(html.replace('<html>','<html lang="FR-ca">'),base).language,'fr');
 assert.equal(extractMultilingualHtml(html.replace('<head>','<head><meta name="robots" content="nofollow">'),base).links.length,0);
});
test('every FR/EN/ES widget message has the same keys and Spanish labels remain Spanish',()=>{
 const keys=Object.keys(interfaceMessages('fr')).sort();for(const lang of ['en','es'])assert.deepEqual(Object.keys(interfaceMessages(lang)).sort(),keys);
 assert.equal(interfaceMessages('es').language,'Idioma');assert.equal(interfaceMessages('es').send,'Enviar');assert.match(interfaceMessages('es').pages(2),/2 páginas/);
});
test('shipped CLI discovers header-only FR/EN/ES alternates, respects scope and robots, then shipped core converses with exact evidence in each partition',async()=>{
 const hits=[];const server=createServer((req,res)=>{hits.push(req.url);if(req.url==='/robots.txt'){res.end('User-agent: *\nDisallow: /private\n');return;}
 const lang=req.url.slice(1);if(!rows[lang]){res.writeHead(404);res.end();return;}
 const row=rows[lang];const declared=lang==='es'?'':` lang="${lang==='en'?'en-GB':'fr-FR'}"`;
 res.setHeader('content-type','text/html');res.end(`<html${declared}><head><title>${row.title}</title>${Object.keys(rows).map(l=>`<link rel="alternate" hreflang="${l}" href="/${l}">`).join('')}<link rel="alternate" hreflang="en" href="/private"><link rel="alternate" hreflang="de" href="https://outside.invalid/de"></head><body><main><h1>${row.title}</h1><p>${row.body}</p></main></body></html>`);
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`;const out=await mkdtemp(join(tmpdir(),'sense-preflight-'));
 try{
 const cli=await execute([url+'/fr','--no-sitemap','--delay-ms','0','--out',out]);assert.equal(cli.code,0,cli.text);
 const manifest=JSON.parse(await readFile(join(out,'languages.json'),'utf8'));assert.deepEqual(Object.keys(manifest.indexes).sort(),['en','es','fr']);assert.ok(!hits.includes('/private'));assert.equal(hits.filter(h=>h==='/fr').length,1);
 const core=await import(join(root,'core/sense-core.js'));
 const assets=await readdir(join(root,'web/assets'));
 const web=await worker(join(root,'web/assets',assets.find(n=>n.startsWith('engine.worker-'))));
 const native=await worker(join(root,'native/sense-worker.js'));
 let requestId=0;
 for(const [lang,row] of Object.entries(rows)){
  const index=JSON.parse(await readFile(join(out,manifest.indexes[lang]),'utf8'));assert.ok(index.pack.articles.every(a=>a.language===lang));
  assert.equal(web({id:++requestId,type:'init',articles:index.pack.articles,contentCorpus:index.contentCorpus}).ok,true);
  const callNative=(type,rest={})=>native(JSON.stringify({protocol:'sense-bridge/1',id:++requestId,type,...rest}));
  assert.equal(callNative('init',{corpus:{index}}).ok,true);
  for(const result of [web({id:++requestId,type:'ask',question:row.question}).value,callNative('ask',{question:row.question}).value]){assert.equal(result.status,'answered',JSON.stringify(result));assert.equal(result.diagnostics.language,lang);assert.ok(result.answer.includes(row.word));}
  const chat=core.createConversation(index.pack,{contentCorpus:index.contentCorpus});
  for(const question of [row.question,row.follow]){const result=chat.ask(question);assert.equal(result.status,'answered',JSON.stringify({lang,question,result}));assert.equal(result.diagnostics.language,lang);assert.ok(result.answer.includes(row.word));assert.ok(result.evidence.length>0);for(const e of result.evidence){const proof=e.fact.evidence;const a=index.pack.articles.find(a=>a.id===proof.source);assert.ok(a);assert.equal(a.text.slice(proof.start,proof.end),proof.quote);assert.ok(a.url.startsWith(url+'/'+lang));}}
  chat.reset();const empty=chat.ask('?');assert.equal(empty.status,'ambiguous');assert.ok(empty.answer.startsWith(row.clarify));
  const missing=chat.ask(lang==='es'?'¿Cuánto cuesta un submarino?':lang==='en'?'How much does a submarine cost?':'Combien coûte un sous-marin ?');assert.equal(missing.status,'not_found');assert.equal(missing.evidence.length,0);
 }
 }finally{await rm(out,{recursive:true,force:true});await new Promise(r=>server.close(r));}
});
