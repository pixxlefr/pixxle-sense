/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
// Browser/Worker-safe prototype. No network, document labels, Node or LLM.
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const words=text=>[...text.matchAll(/[\p{L}\p{N}]+/gu)].map(m=>({text:m[0],word:norm(m[0]),start:m.index,end:m.index+m[0].length}));
const predicateForms={visibility:'voir vois voyez voit visible visibles invisible invisibles introuvable introuvables apparait apparaissent affiche affichent afficher retrouver retrouve trouver trouve',create:'cree creez creer creation ajoute ajouter ajout inscrit inscrire enregistre enregistrer',delete:'supprimer supprime suppression effacer efface'};
const predicates=new Map(Object.entries(predicateForms).flatMap(([p,forms])=>forms.split(' ').map(w=>[w,p])));
const stops=new Set(('avec apres avant cette cet ces dans depuis pour pourtant mais lorsque alors encore toujours plus sans impossible aucun aucune celui celle notre votre leurs lequel quelle quels elles vous nous sont etre avoir fait faire doit peut faut veut peux veux pixxle business manager voici comment pourquoi quand ainsi tous toute toutes chaque meme entre sous vers selon chez depuis jusqu utilisez cliquez bouton etape service documentation indication demande indique permet informations information renseigner fois grace document officiel deja uniquement possible disponible suivant suivante suivant titre bien bienvenu accueil article articles source sources sur une des les est pas qui que du aux au ne on un se ce le la de en il je tu et ou a mon mes son sa ses ton tes ont ai as avons avez avais avait vient venez dont dont pendant tandis parce comme ce sont non premier second deuxieme dernier derniere maintenant suite indiquee concerne veuillez rendez ouvrir choisir saisir connectez votre telecharger contactez gratuitement necessaire veuillez fait faire tres aussi faire peut peuvent doit doivent faut sera serez seront etes nombre annee jour jours heure heures minutes minute lundi mardi mercredi jeudi vendredi samedi dimanche hier aujourd demain').split(/\s+/));
const singular=w=>w.length>4&&w.endsWith('s')?w.slice(0,-1):w;
export function documentVocabulary(articles){
 const names=new Set();
 for(const article of articles)for(const t of words(article.text))if(t.word.length>=4&&!stops.has(t.word)&&!predicates.has(t.word)&&!/^\d/.test(t.word))names.add(singular(t.word));
 return names;
}
export function units(text,vocabulary){
 const ts=words(text),entities=[],anchors=[];
 for(let i=0;i<ts.length;i++){
  const t=ts[i];if(predicates.has(t.word))anchors.push({...t,index:i,predicate:predicates.get(t.word),id:'p'+i});
  else if(vocabulary.has(singular(t.word)))entities.push({...t,index:i,canonical:singular(t.word),id:'m'+i});
 }
 return {text,tokens:ts,entities,anchors};
}
function clause(unit,anchor){
 let start=0,end=unit.tokens.length;
 for(let i=0;i<unit.tokens.length;i++)if(['mais','pourtant','cependant'].includes(unit.tokens[i].word)){
  if(i<anchor.index)start=i+1;else {end=i;break;}
 }
 // Sentence boundaries constrain scope; a fronted location comma does not.
 for(let i=start;i<anchor.index;i++)if(/[.!?;]/.test(unit.text.slice(unit.tokens[i].end,unit.tokens[i+1]?.start)))start=i+1;
 for(let i=anchor.index;i<end-1;i++)if(/[.!?;]/.test(unit.text.slice(unit.tokens[i].end,unit.tokens[i+1].start))){end=i+1;break;}
 return {start,end,tokens:unit.tokens.slice(start,end)};
}
const DIM=1024;
function hashed(names){const counts=new Map();for(const name of names){let h=2166136261;for(const c of name)h=Math.imul(h^c.codePointAt(0),16777619);const k=(h>>>0)%DIM;counts.set(k,(counts.get(k)??0)+1);}return [...counts].map(([k,v])=>[k,v/Math.sqrt(names.length)]);}
export function relationFeatures(unit,anchor,entity){
 const c=clause(unit,anchor),names=['bias','predicate:'+anchor.predicate];
 const entityIndices=new Set(unit.entities.map(e=>e.index));
 const masked=unit.tokens.map((t,i)=>entityIndices.has(i)?'ENTITY':t.word);
 if(entity){
  names.push('order:'+(entity.index<anchor.index?'before':'after'),'sameClause:'+(entity.index>=c.start&&entity.index<c.end),'distance:'+Math.min(8,Math.abs(entity.index-anchor.index)));
  for(let d=-3;d<=2;d++)if(d&&unit.tokens[entity.index+d])names.push(`entity:${d}:`+masked[entity.index+d]);
  const between=masked.slice(Math.min(anchor.index,entity.index)+1,Math.max(anchor.index,entity.index));
  for(const word of between)names.push('between:'+word);
 }else{
  names.push('anchor:'+anchor.word);
  const local=masked.slice(c.start,c.end);
  for(let i=0;i<local.length;i++)for(let size=1;size<=3&&i+size<=local.length;size++)names.push('ng:'+local.slice(i,i+size).join('/'));
 }
 return hashed(names);
}
function probabilities(head,x){const scores=head.labels.map((_,i)=>x.reduce((sum,[k,v])=>sum+head.weights[i][k]*v,0));const max=Math.max(...scores),exps=scores.map(v=>Math.exp(v-max)),total=exps.reduce((a,b)=>a+b,0);return exps.map(v=>v/total);}
function classify(head,x,threshold){const p=probabilities(head,x),best=p.indexOf(Math.max(...p));return {label:p[best]>=threshold?head.labels[best]:'unknown',score:p[best],scores:Object.fromEntries(head.labels.map((v,i)=>[v,p[i]]))};}
export function trainRelations(rows){
 const examples={role:[],polarity:[]};
 for(const row of rows){const u=units(row.text,new Set(row.entities.map(singular)));
  for(const a of u.anchors){const gold=row.relations.find(r=>r.anchor===a.start);if(!gold)continue;
   examples.polarity.push({x:relationFeatures(u,a),label:gold.polarity});
   for(const m of u.entities)examples.role.push({x:relationFeatures(u,a,m),label:m.start===gold.target?'target':m.start===gold.location?'location':'none'});
  }
 }
 const heads={};let seed=20261126;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const [name,data]of Object.entries(examples)){
  const labels=[...new Set(data.map(e=>e.label))].sort(),head={labels,weights:labels.map(()=>Array(DIM).fill(0))};
  if(labels.length<2)throw Error('Training needs contrasting labels: '+name);
  for(let epoch=0;epoch<60;epoch++){
   const order=data.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
   for(const index of order){const e=data[index],p=probabilities(head,e.x),rate=.35/(1+epoch*.03);for(let i=0;i<labels.length;i++)for(const [k,v]of e.x)head.weights[i][k]-=rate*((p[i]-(labels[i]===e.label?1:0))*v+.0001*head.weights[i][k]);}
  }
  head.weights=head.weights.map(w=>w.map(v=>Math.round(v*1e5)/1e5));heads[name]=head;
 }
 return {format:'sense-relations-prototype/1',dimension:DIM,threshold:.7,seed:20261126,trainingRows:rows.length,heads};
}
function modality(unit,anchor){
 const c=clause(unit,anchor).tokens.map(t=>t.word).join(' ');
 if(/\b(?:si|supposons|supposant|imaginons)\b/.test(c))return 'hypothetical';
 if(/\b(?:ne veux pas|ne souhaite pas|pas envie|refuse)\b/.test(c))return 'unwillingness';
 if(/\b(?:ne peux pas|impossible|incapable)\b/.test(c)&&anchor.predicate!=='visibility')return 'inability';
 if(/\b(?:veux|voudrais|souhaite|comment|creer|ajouter|inscrire|enregistrer|supprimer|effacer)\b/.test(c)&&anchor.predicate!=='visibility')return 'desire';
 return 'asserted';
}
export function analyzeRelations(text,vocabulary,model,{statistical=true}={}){
 const unit=units(text,vocabulary),relations=[],references=[];
 for(const anchor of unit.anchors){
  const scope=clause(unit,anchor),candidates=unit.entities.filter(e=>e.index>=scope.start&&e.index<scope.end);
  const scores=candidates.map(entity=>{
   if(statistical)return {entity,...classify(model.heads.role,relationFeatures(unit,anchor,entity),model.threshold)};
   const before=unit.tokens.slice(Math.max(0,entity.index-2),entity.index).map(t=>t.word);
   return {entity,label:before.some(w=>['dans','sur','sous','vers'].includes(w))?'location':'target',score:null};
  });
  const select=role=>{const found=scores.filter(s=>s.label===role);return found.length===1?found[0]:null;};
  let target=select('target');const location=select('location');
  // Bounded same-message anaphora only: one prior entity, a third-person
  // pronoun, and no competing target. Never carries an entity across messages.
  if(!target&&anchor.predicate==='visibility'){
   const prior=unit.entities.filter(e=>e.index<scope.start);
   const pronouns=scope.tokens.filter(t=>['il','elle'].includes(t.word));
   if(prior.length===1&&pronouns.length===1){const p=pronouns[0],ref={...p,id:'r'+p.start,canonical:prior[0].canonical,type:'reference'};references.push({...ref,antecedent:prior[0].id,origin:'bounded_same_message_rule'});target={entity:ref,score:null};}
  }
  const polarity=statistical?classify(model.heads.polarity,relationFeatures(unit,anchor),model.threshold):{label:/\b(?:pas|plus|sans|impossible|invisible|introuvable|aucun|aucune)\b/.test(scope.tokens.map(t=>t.word).join(' '))?'negative':'positive',score:null};
  relations.push({predicate:anchor.predicate,anchor:anchor.id,roles:{...(target?{target:target.entity.id}:{}),...(location?{location:location.entity.id}:{})},polarity:polarity.label,modality:modality(unit,anchor),scores:{target:target?.score??null,location:location?.score??null,polarity:polarity.score},candidates:scores.map(s=>({mention:s.entity.id,role:s.label,score:s.score}))});
 }
 return {format:'sense-relational-chat/1',method:statistical?'learned-edges-with-bounded-units':'rule-ablation-with-bounded-units',experimental:true,calibratedConfidence:false,mentions:[...unit.entities.map(e=>({id:e.id,type:'entity',text:e.text,start:e.start,end:e.end,canonical:e.canonical})),...unit.anchors.map(a=>({id:a.id,type:'predicate',text:a.text,start:a.start,end:a.end})),...references],relations,references,limitations:['French bounded predicate vocabulary','Corpus token vocabulary is not a general entity recognizer','Only bounded same-message coreference; dialogue stays with the existing engine','Scores are not calibrated probabilities of correctness']};
}
/** Conservative transport to the existing evidence engine, not new facts.
 * Only one explicitly reported completed creation and one negative observation
 * of the same target may be rewritten. Other inputs remain byte-for-byte intact.
 */
export function evidenceQuery(question,graph){
 const relations=graph.relations,creations=relations.filter(r=>r.predicate==='create'),visibility=relations.filter(r=>r.predicate==='visibility');
 if(creations.length!==1||visibility.length!==1||relations.length!==2)return {question,used:false,reason:'unsupported_or_multiple_relations'};
 const [created]=creations,[seen]=visibility;
 const mention=id=>graph.mentions.find(m=>m.id===id);
 const target=mention(created.roles.target),observed=mention(seen.roles.target),location=mention(seen.roles.location);
 if(!target||!observed||target.canonical!==observed.canonical||created.polarity!=='positive'||seen.polarity!=='negative'||created.modality!=='asserted'||seen.modality!=='asserted')return {question,used:false,reason:'uncertain_roles_polarity_or_modality'};
 const bound=new Set([created.roles.target,seen.roles.target,seen.roles.location,...graph.references.map(r=>r.antecedent)]);
 if(graph.mentions.some(m=>m.type==='entity'&&!bound.has(m.id)))return {question,used:false,reason:'unresolved_entity_preserved_verbatim'};
 const n=norm(question).replace(/[’']/g,' ');
 // Explicit past-tense syntax is required in addition to learned relations.
 if(!/\b(?:j ai|nous avons) (?:cree|ajoute|inscrit|enregistre)\b/.test(n)||/\b(?:si|supposons|imaginons|ne|n) (?:pas |jamais )?(?:cree|ajoute|inscrit|enregistre)\b/.test(n))return {question,used:false,reason:'completed_event_not_established'};
 // Do not drop a separate condition, question or quantity when normalizing.
 if(/\b(?:si|apres validation|avant validation|sauf|uniquement|seulement|pourquoi|combien|jours|heures|minutes|personnes|euros|garanti)\b/.test(n)||/\d/.test(n))return {question,used:false,reason:'additional_constraints_preserved_verbatim'};
 const temporal=[...question.matchAll(/\b(?:hier|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/giu)];
 if(temporal.length>1)return {question,used:false,reason:'multiple_times'};
 const syntax=new Set('j je ai nous avons mon ma mes le la les l un une des et mais pourtant cependant il elle n ne pas plus toujours encore dans sur est ce c normal hier lundi mardi mercredi jeudi vendredi samedi dimanche'.split(' '));
 const uncovered=words(question).some(t=>!syntax.has(t.word)&&!graph.mentions.some(m=>m.start<=t.start&&m.end>=t.end));
 if(uncovered)return {question,used:false,reason:'unparsed_words_preserved_verbatim'};
 let place='';
 if(location){const ts=words(question),i=ts.findIndex(t=>t.start===location.start);const prep=ts.slice(Math.max(0,i-2),i).find(t=>['dans','sur'].includes(t.word));if(!prep)return {question,used:false,reason:'unresolved_location_scope'};place=' '+question.slice(prep.start,location.end);}
 return {question:`J’ai ajouté mon ${target.text}${temporal.length?' '+temporal[0][0]:''}, mais mon ${target.text} n’apparaît pas${place}.`,used:true,reason:'explicit_creation_and_negative_visibility',original:question};
}
