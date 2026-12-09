/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {extractStaticHtml} from '../../src/indexing/html.ts';
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';
import {attachProcedureVideo} from '../../experiments/relational-lab/chat-support.mjs';

const page=(body,lang='fr')=>`<html lang="${lang}"><head><title>Guide</title></head><body><nav>Navigation ignorée</nav><main>${body}</main></body></html>`;
const extract=(body,lang='fr',url='https://docs.example.test/guide')=>extractStaticHtml(page(body,lang),url);
const proofs=articles=>{compileKnowledgePack(articles);for(const a of articles)for(const m of [...a.media,...a.links])assert.equal(a.text.slice(m.evidence.start,m.evidence.end),m.evidence.quote);};

test('CMS loose text, article headers, FAQ details, definition lists and tables remain searchable without hidden navigation',()=>{
 const result=extract(`<article><header><h1>Observatoire</h1><p>Guide public de l’observatoire.</p></header>
 <div>Les visites commencent <span>à vingt heures</span>.</div><h2>Tarifs</h2><table><tr><th>Catégorie</th><th>Prix</th></tr><tr><td>Adulte</td><td>12 euros</td></tr></table>
 <h2>Questions</h2><details><summary>Faut-il réserver ?</summary><div>La réservation est obligatoire.</div></details><dl><dt>Accès</dt><dd>Entrée nord.</dd></dl>
 <div style="display: none">SECRET</div><div aria-hidden="true">SECRET</div><aside>Apportez votre billet.</aside></article>`);
 const text=result.articles.map(a=>a.text).join('\n');
 for(const value of ['Guide public','Les visites commencent à vingt heures.','Adulte | 12 euros','Faut-il réserver','réservation est obligatoire','Entrée nord','Apportez votre billet'])assert.ok(text.includes(value),value);
 assert.doesNotMatch(text,/SECRET|Navigation ignorée/);proofs(result.articles);
});
test('exact paragraph provenance keeps unrelated action links out of another answer',()=>{
 const result=extract('<h1>Atelier</h1><p>Réservez votre <a href="/billets">billet</a>.</p><p>Consultez les <a href="/horaires">horaires</a>.</p>');
 const links=result.articles[0].links;assert.equal(links.length,2);
 assert.equal(links[0].evidence.quote,'Réservez votre billet.');assert.equal(links[1].evidence.quote,'Consultez les horaires.');proofs(result.articles);
});
test('nested headings keep the parent scope and ordered procedures keep all steps',()=>{
 const result=extract('<h1>Instrument</h1><h2>Installation</h2><h3 id="windows">Windows</h3><ol start="2"><li>Ouvrez le fichier.</li><li>Validez le chemin.</li></ol><h2>Suppression</h2><h3>Windows</h3><p>Supprimez le dossier.</p>');
 assert.match(result.articles[0].text,/# Instrument — Installation — Windows/);assert.match(result.articles[0].text,/2\. Ouvrez le fichier\. 3\. Validez le chemin\./);assert.match(result.articles[0].url,/#windows$/);
 assert.match(result.articles[1].text,/# Instrument — Suppression — Windows/);
});
test('videos retain local caption language and both procedure attachment and follow-ups exclude explicitly different languages',()=>{
 const result=extract('<h1>Créer un compte</h1><p>Pour créer un compte, ouvrez le formulaire.</p><h2>Vidéos</h2><p>Tutoriel en français</p><p><iframe src="https://www.youtube.com/embed/abcdefghijk"></iframe></p><p>Tutorial in English</p><p><iframe src="https://player.vimeo.com/video/123456"></iframe></p>');
 const media=result.articles.flatMap(a=>a.media);assert.deepEqual(media.map(m=>m.language),['fr','en']);assert.deepEqual(media.map(m=>m.evidence.quote),['Tutoriel en français','Tutorial in English']);proofs(result.articles);
 const pack=compileKnowledgePack(result.articles);
 const answer=attachProcedureVideo({status:'answered',diagnostics:{intent:'procedure',language:'fr'},media:[],evidence:[{fact:{evidence:{source:result.articles[0].id}}}]},pack);
 assert.equal(answer.media.length,1);assert.match(answer.media[0].url,/abcdefghijk/);
 const session=createRelationalChatSession();assert.equal(session({id:1,type:'init',articles:result.articles}).ok,true);
 assert.equal(session({id:2,type:'ask',question:'Comment créer un compte ?'}).value.status,'answered');
 const follow=session({id:3,type:'ask',question:'Tu as une vidéo ?'}).value;assert.equal(follow.status,'answered');assert.equal(follow.media.length,1);assert.equal(follow.media[0].language,'fr');
});
test('unsafe links, ignored sections and truncation cannot lend resources to another passage',()=>{
 const result=extract('<h1>Guide</h1><p>Texte bref.</p><p>Un long texte à ignorer <a href="https://external.test">lien</a><img src="/large.png"></p><a href="javascript:alert(1)">Piège</a><div data-sense-ignore><img src="/hidden.png"></div>');
 assert.ok(result.articles.every(a=>a.links.every(l=>l.url.startsWith('http'))));
 const bounded=extractStaticHtml(page('<h1>Guide</h1><p>Texte bref.</p><p>Un long texte à ignorer <img src="/large.png"></p>'),'https://docs.example.test',{maxCharacters:12});
 assert.equal(bounded.truncated,true);assert.equal(bounded.articles.flatMap(a=>a.media).length,0);
});
for(const [lang,title,start,follow,download,body] of [
 ['fr','Créer un compte Aster','Comment créer un compte Aster ?','Et pour télécharger l’application ?','Télécharger l’application','Ouvrez le lien pour télécharger l’application.'],
 ['en','Create an Aster account','How do I create an Aster account?','And download the application?','Download the app','Open the link to download the app.'],
 ['es','Crear una cuenta Aster','¿Cómo crear una cuenta Aster?','¿Y descargar la aplicación?','Descargar la aplicación','Abra el enlace para descargar la aplicación.']
])test(`${lang}: continued facet stays in the active guide despite an equally matching unrelated guide`,()=>{
 const articles=[...extract(`<h1>${title}</h1><p>${lang==='fr'?'Pour créer un compte Aster, ouvrez le formulaire.':lang==='en'?'To create an Aster account, open the form.':'Para crear una cuenta Aster, abra el formulario.'}</p><h2>${download}</h2><p>${body}</p><h2>Autres / Other / Otros</h2><p>${body}</p>`,lang).articles,...extract(`<h1>Boreal — ${download}</h1><p>${body}</p>`,lang,'https://docs.example.test/boreal').articles];
 const session=createRelationalChatSession();assert.equal(session({id:1,type:'init',articles}).ok,true);
 const first=session({id:2,type:'ask',question:start}).value;assert.equal(first.status,'answered',JSON.stringify(first));
 const next=session({id:3,type:'ask',question:follow}).value;assert.equal(next.status,'answered',JSON.stringify(next));assert.equal(next.diagnostics.resolution,'follow_up');assert.ok(next.evidence.every(e=>e.fact.evidence.source.startsWith('https://docs.example.test/guide#')));
 const changed=session({id:4,type:'ask',question:`${download} Boreal`}).value;assert.ok(changed.evidence.every(e=>e.fact.evidence.source.startsWith('https://docs.example.test/boreal#')),JSON.stringify(changed));assert.equal(changed.status,'answered',JSON.stringify(changed));
});

test('a scoped procedure returns its full instructions and precautions, without borrowing the next section',()=>{
 const result=extract('<h1>Imprimante</h1><h2>Ajouter une imprimante</h2><p>Pour ajouter une imprimante, ouvrez Réglages.</p><p>Ensuite, saisissez son adresse réseau.</p><p>Vous devez conserver le code de validation.</p><h2>Supprimer une imprimante</h2><p>Effacez la configuration.</p>');
 const session=createRelationalChatSession();assert.equal(session({id:1,type:'init',articles:result.articles}).ok,true);
 const answer=session({id:2,type:'ask',question:'Comment ajouter une imprimante ?'}).value;
 assert.equal(answer.status,'answered',JSON.stringify(answer));assert.match(answer.answer,/adresse réseau/);assert.match(answer.answer,/conserver le code/);assert.doesNotMatch(answer.answer,/Effacez/);assert.equal(answer.diagnostics.sectionExpansion,'source-heading/1');assert.equal(answer.evidence.length,3);
});
test('loose inline links retain their surrounding sentence',()=>{
 const result=extract('<h1>Inscription</h1><div>Consultez les <a href="/tarifs">tarifs</a> avant de réserver.</div>');
 assert.match(result.articles[0].text,/Consultez les tarifs avant de réserver\./);assert.equal(result.articles[0].links[0].evidence.quote,'Consultez les tarifs avant de réserver.');proofs(result.articles);
});

test('a figure caption used as video evidence is not indexed twice',()=>{
 const result=extract('<h1>Guide</h1><figure><iframe src="https://player.vimeo.com/video/123456"></iframe><figcaption>Tutorial in English</figcaption></figure>');
 assert.equal(result.articles[0].text.match(/Tutorial in English/g).length,1);proofs(result.articles);
});

test('continued English app download prefers the specific heading over related application summaries',()=>{
 const articles=extract('<h1>Create an Aster account</h1><h2>Create your account</h2><p>To create an Aster account, open the form.</p><h2>Download Aster</h2><p>Install the free app. Download on the App Store.</p><h2>Related articles</h2><h3>Find apps</h3><p>Browse the app catalogue and open an application download page.</p><h3>Manage apps</h3><p>Manage your applications.</p>', 'en').articles;
 const session=createRelationalChatSession();session({id:1,type:'init',articles});
 assert.equal(session({id:2,type:'ask',question:'How do I create an Aster account?'}).value.status,'answered');
 const answer=session({id:3,type:'ask',question:'And download the application?'}).value;
 assert.equal(answer.status,'answered');assert.match(answer.answer,/Install the free app/);assert.doesNotMatch(answer.answer,/catalogue/);
});
