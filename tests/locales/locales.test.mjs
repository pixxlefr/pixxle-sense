/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {importContent,localizedIndexes,translationTemplate} from '../../src/indexing/locales.ts';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {chooseLocale,fetchLocalizedIndex} from '../../release/runtime/localized-index.mjs';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';
const fr={id:'account-fr',url:'https://example.test/help/account',language:'fr',text:'# Créer un compte\nPour créer un compte, ouvrez l’application et cliquez sur Créer un compte.'};
const en={id:'account-en',url:'https://example.test/en/account',language:'en-GB',text:'# Create an account\nTo create an account, open the application and select Create account.'};
const fixture=(articles=[fr])=>({format:'sense-site-index/1',createdAt:new Date().toISOString(),startUrl:'https://example.test/help',configuration:'test',pack:compileKnowledgePack(articles),pages:articles.map(a=>({url:a.url,status:'indexed',links:[],articleIds:[a.id]})),stats:{pages:articles.length,sections:articles.length,characters:100,media:0,reused:0},limits:{},warnings:[]});
const manifest={format:'sense-language-index/1',defaultLanguage:'fr',indexes:{fr:'fr/index.json',en:'en/index.json'}};
test('bilingual pages are partitioned, regional tags normalized and evidence bounded to each language',()=>{
 const result=localizedIndexes(fixture([fr,en]),[fr,en]);assert.equal(result.defaultLanguage,'fr');
 for(const language of ['fr','en']){const index=result.indexes.get(language);assert.equal(index.pack.language,language);assert.equal(index.pack.articles.length,1);assert.equal(index.pack.articles[0].language,language);assert.equal(index.pages.length,1);for(const s of index.contentCorpus.statements){assert.ok(s.evidence.source===index.pack.articles[0].id);assert.equal(index.pack.articles[0].text.slice(s.evidence.start,s.evidence.end),s.evidence.quote);}}
 assert.throws(()=>localizedIndexes(fixture(),[fr],'en'),/no content/);
 const shared=localizedIndexes(fixture(),[fr,{...en,url:fr.url},{...en,id:'second-en',url:fr.url}]).indexes.get('en');assert.equal(shared.pages.length,1);assert.equal(shared.pages[0].articleIds.length,2);
});
test('a provided translation is anchored to the original and rejects stale, empty or forged sources',()=>{
 const source=fixture();const template=translationTemplate(source,'en');assert.equal(template.articles[0].text,'');assert.throws(()=>importContent(source,[template]),/empty/);
 const row=template.articles[0];row.text=en.text;
 const imported=importContent(source,[template]);assert.equal(imported.length,2);assert.equal(imported[1].provenance.kind,'provided-translation');assert.equal(imported[1].url,fr.url);assert.equal(imported[1].media,undefined);
 const english=localizedIndexes(source,imported).indexes.get('en');assert.equal(english.pack.articles[0].text,en.text);
 assert.throws(()=>importContent(fixture([{...fr,text:fr.text+' Changed.'}]),[template]),/changed/);
 assert.throws(()=>importContent(source,[{...template,articles:[{...row,url:'https://evil.test/a'}]}]),/indexed site/);
 assert.throws(()=>importContent(source,[{...template,articles:[{...row,id:fr.id}]}]),/duplicate/);
 assert.throws(()=>importContent(source,[{...template,articles:[{...row,language:'../../en'}]}]),/Invalid/);
});
test('locale choice honors explicit language, auto page locale, fallback and unavailable languages',()=>{
 assert.equal(chooseLocale(manifest,'auto','en-GB').language,'en');assert.equal(chooseLocale(manifest,'en','fr').language,'en');assert.equal(chooseLocale(manifest,'auto','de').language,'fr');
 assert.throws(()=>chooseLocale(manifest,'de','fr'),/unavailable/);assert.throws(()=>chooseLocale({...manifest,indexes:{'../en':'x'}},'auto','en'),/mapping/);
});
test('browser loader downloads only the chosen corpus, validates isolation and blocks external index URLs',async()=>{
 const original=globalThis.fetch,calls=[];
 const english=localizedIndexes(fixture([fr,en]),[fr,en]).indexes.get('en');
 globalThis.fetch=async(url,options)=>{calls.push([url,options]);return new Response(JSON.stringify(url.endsWith('languages.json')?manifest:english),{headers:{'content-type':'application/json'}});};
 try{
  const index=await fetchLocalizedIndex('/data/languages.json','https://example.test/page','en','fr');assert.equal(index.pack.language,'en');assert.deepEqual(calls.map(c=>c[0]),['https://example.test/data/languages.json','https://example.test/data/en/index.json']);assert.ok(calls.every(c=>c[1].credentials==='omit'&&c[1].redirect==='error'));
  await assert.rejects(()=>fetchLocalizedIndex('https://external.test/index.json','https://example.test/page','en','fr'),/same-origin/);
  globalThis.fetch=async()=>new Response(JSON.stringify({...manifest,indexes:{fr:'fr/index.json',en:'https://external.test/index.json'}}),{headers:{'content-type':'application/json'}});
  await assert.rejects(()=>fetchLocalizedIndex('/languages.json','https://example.test/page','en','fr'),/same-origin/);
  globalThis.fetch=async url=>new Response(JSON.stringify(url.endsWith('languages.json')?manifest:fixture()),{headers:{'content-type':'application/json'}});
  await assert.rejects(()=>fetchLocalizedIndex('/languages.json','https://example.test/page','en','fr'),/does not match/);
 }finally{globalThis.fetch=original;}
});
test('English session responds from English evidence and keeps English fallback for a short follow-up',()=>{
 const session=createRelationalChatSession();assert.equal(session({id:1,type:'init',articles:[{...en,language:'en'}]}).ok,true);
 const answer=session({id:2,type:'ask',question:'How do I create an account?'}).value;assert.equal(answer.status,'answered');assert.ok(answer.evidence.every(e=>e.fact.evidence.source===en.id));assert.match(answer.answer,/Create account/);
 const next=session({id:3,type:'ask',question:'?'}).value;assert.equal(next.diagnostics.language,'en');assert.equal(next.diagnostics.relational.graph,null);
});
test('shipped CLI creates an English-only assistance corpus from a French capture and preserves the previous output on invalid import',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'sense-locales-'));const cli=resolve('releases/sense-1.0.0-beta.3/indexer/sense-index.mjs');
 try{
  const source=join(dir,'source.json'),out=join(dir,'out');await writeFile(source,JSON.stringify(fixture()));
  execFileSync(process.execPath,[cli,'--from-index',source,'--out',out,'--translation-template','en']);
  const template=JSON.parse(await readFile(join(out,'translations-en.json'),'utf8'));template.articles[0].text=en.text;const file=join(dir,'english.json');await writeFile(file,JSON.stringify(template));
  execFileSync(process.execPath,[cli,'--from-index',source,'--out',out,'--import-content',file]);
  const languages=JSON.parse(await readFile(join(out,'languages.json'),'utf8'));assert.deepEqual(Object.keys(languages.indexes),['fr','en']);
  const english=JSON.parse(await readFile(join(out,'en/index.json'),'utf8'));assert.equal(english.pack.language,'en');assert.equal(english.pack.articles[0].url,fr.url);assert.equal(english.pack.articles[0].provenance.kind,'provided-translation');
  const before=await readFile(join(out,'index.json'),'utf8');template.articles[0].sourceSha256='bad';await writeFile(file,JSON.stringify(template));
  assert.throws(()=>execFileSync(process.execPath,[cli,'--from-index',source,'--out',out,'--import-content',file],{stdio:'pipe'}));assert.equal(await readFile(join(out,'index.json'),'utf8'),before);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('shipped portable conversation uses English evidence and language',async()=>{
 const core=await import('../../releases/sense-1.0.0-beta.3/core/sense-core.js');
 const pack=core.compileKnowledgePack([{...en,language:'en'}],'en');
 const chat=core.createConversation(pack,{contentCorpus:core.compileContentCorpus(pack.articles)});
 const answer=chat.ask('How do I create an account?');assert.equal(answer.status,'answered');assert.equal(answer.diagnostics.language,'en');assert.ok(answer.evidence.every(e=>e.fact.evidence.source===en.id));assert.match(answer.answer,/Create account/);
});
