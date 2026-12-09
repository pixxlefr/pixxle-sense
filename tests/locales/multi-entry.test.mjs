/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {indexSites} from '../../src/indexing/multi-crawl.ts';
import {localizedIndexes} from '../../src/indexing/locales.ts';
const cli=resolve('releases/sense-1.0.0-beta.2/indexer/sense-index.mjs');
const execute=args=>new Promise(resolve=>{const child=spawn(process.execPath,[cli,...args]);let text='';child.stdout.on('data',b=>text+=b);child.stderr.on('data',b=>text+=b);child.on('close',code=>resolve({code,text}));});
async function site(run){
 const hits=[];const server=createServer((req,res)=>{hits.push(req.url);if(req.url==='/robots.txt'){res.writeHead(200,{'content-type':'text/plain'});res.end('User-agent: *\nDisallow: /private\n');return;}
 const language={'/fr':'fr','/en':'en-GB','/es':'es','/private':'en','/noindex':'en'}[req.url];
 if(!language){res.writeHead(404);res.end('missing');return;}
 res.writeHead(200,{'content-type':'text/html'});res.end(`<html lang="${language}"><head><title>Help ${language}</title>${req.url==='/noindex'?'<meta name="robots" content="noindex">':''}</head><body><main><h1>${language==='fr'?'Créer un compte':language==='es'?'Crear una cuenta':'Create an account'}</h1><p>${language==='fr'?'Ouvrez l’application et créez votre compte.':language==='es'?'Abra la aplicación para crear una cuenta.':'Open the application to create an account.'}</p><a href="/fr">French guide</a></main></body></html>`);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const root=`http://127.0.0.1:${server.address().port}`;
 try{await run(root,hits);}finally{await new Promise(r=>server.close(r));}
}
test('unlinked FR/EN/ES seeds share one crawl, are deduplicated and produce distinct language corpora',()=>site(async(root,hits)=>{
 const index=await indexSites([root+'/fr',root+'/en',root+'/es',root+'/en#duplicate'],{sitemap:false,delayMs:0,maxPages:3});
 assert.equal(index.stats.pages,3);assert.equal(hits.filter(x=>x==='/robots.txt').length,1);assert.equal(hits.filter(x=>x==='/en').length,1);
 const result=localizedIndexes(index,index.pack.articles);assert.deepEqual([...result.indexes.keys()],['fr','en','es']);for(const [language,data]of result.indexes)assert.ok(data.pack.articles.every(a=>a.language===language));
}));
test('all seeds share page limits and respect robots, exclusions and noindex',()=>site(async(root,hits)=>{
 const limited=await indexSites([root+'/fr',root+'/en',root+'/es'],{sitemap:false,delayMs:0,maxPages:2});assert.equal(limited.pages.length,2);assert.ok(!hits.includes('/es'));
 hits.length=0;const filtered=await indexSites([root+'/fr',root+'/private',root+'/noindex'],{sitemap:false,delayMs:0});assert.ok(!hits.includes('/private'));assert.equal(filtered.pages.find(p=>p.url.endsWith('/private')).status,'blocked');assert.equal(filtered.pages.find(p=>p.url.endsWith('/noindex')).status,'noindex');assert.equal(filtered.pack.articles.length,1);
}));
test('invalid or cross-origin seeds are rejected before network access',()=>site(async(root,hits)=>{
 for(const urls of [[root+'/fr','https://other.test/en'],[root+'/fr',root+'/en?x=1'],[root+'/fr','file:///tmp/data']])await assert.rejects(()=>indexSites(urls,{delayMs:0}));
 await assert.rejects(()=>indexSites([root+'/fr',root+'/en'],{includePaths:['/fr']}),/excluded/);assert.equal(hits.length,0);
}));
test('shipped CLI accepts repeated URLs and positional seeds, retains every language offline and preserves output on invalid scope',()=>site(async(root)=>{
 const dir=await mkdtemp(join(tmpdir(),'sense-multi-'));
 try{
 const live=await execute([root+'/fr','--url',root+'/en',root+'/es','--multilingual','--no-sitemap','--delay-ms','0','--out',dir]);assert.equal(live.code,0,live.text);
 const manifest=JSON.parse(await readFile(join(dir,'languages.json'),'utf8'));assert.deepEqual(Object.keys(manifest.indexes),['fr','en','es']);
 const capture=JSON.parse(await readFile(join(dir,'capture.json'),'utf8'));assert.equal(capture.pack.articles.length,3);assert.equal(capture.startUrls.length,3);
 const before=await readFile(join(dir,'languages.json'),'utf8');const invalid=await execute([root+'/fr','--url','https://other.test/en','--out',dir]);assert.equal(invalid.code,1);assert.equal(await readFile(join(dir,'languages.json'),'utf8'),before);
 const offline=await execute(['--from-index',join(dir,'capture.json'),'--out',join(dir,'offline'),'--translation-template','de']);assert.equal(offline.code,0,offline.text);assert.deepEqual(Object.keys(JSON.parse(await readFile(join(dir,'offline/languages.json'),'utf8')).indexes),['fr','en','es']);
 const mixed=await execute(['--from-index',join(dir,'capture.json'),'--url',root+'/en','--out',dir]);assert.equal(mixed.code,1);
 }finally{await rm(dir,{recursive:true,force:true});}
}));
