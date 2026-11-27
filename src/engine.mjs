/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/* SENSE LAB 0.1: extractive, deterministic, document-grounded conversational baseline.
   No LLM, pretrained weights, embeddings or remote API.
   This is an experiment, not a general-purpose NLU system. */

const STOP=new Set(`a ai ait alors au aucun aussi aux avec avoir ce ceci cela ces cet cette chez comme comment dans de des du elle elles en est et etre fait faire faut il ils je j la le les leur lui ma mais me mes moi mon ne ni nos notre nous on ou par pas peut peux plus pour pourquoi quand que quel quelle quels quelles qui quoi sa se ses si son sont sur ta te tes ton tu un une vos votre vous y c d l n qu estce voudrais veux souhaite souhaiter savoir juste deja encore maintenant donc bien simplement svp merci puis apres`.split(' '));

// Small explicit vocabulary for this baseline. This is a declared limitation:
// a production Reader must not require one handcrafted dictionary per documentation.
const GROUPS={
  etabliss:['restaurant','restaurants','commerce','commerces','entreprise','entreprises','boutique','boutiques','hotel','hotels','etablissement','etablissements'],
  ajout:['ajout','ajouter','ajoute','ajoutes','creation','creer','cree','inscrire','inscription','referencer','referencement','enregistrer'],
  visibilite:['apparaissait','apparait','apparaitre','apparu','visible','visibilite','introuvable','invisible','trouve','trouver','retrouve','retrouver','figure','figurer','affiche','afficher'],
  tarif:['tarif','tarifs','gratuit','gratuite','gratuits','gratuites','payer','paye','payant','payante','paiement','prix','cout','coute','combien','facture'],
  multiple:['plusieurs','trois','deux','quatre','cinq','multiples','nombreux','nombreuses'],
  horaires:['horaire','horaires','heure','heures','ouverture','ouvert','fermeture','ferme','plages'],
  adresse:['adresse','localisation','position','geolocalisation','emplacement'],
  qr:['qr','codeqr','qrcode'],
  avis:['avis','commentaires','evaluation','evaluations'],
  compte:['compte','identifiant','identification','connexion','connecter','connecte','login'],
  code:['code','codes','expire','expiration','perime','temporaire'],
  internet:['internet','reseau','horsligne','offline','connexioninternet','4g','wifi'],
  bluetooth:['bluetooth','ble'],
  voix:['vocal','vocaux','voix','audio','parler','message','messages'],
  discussions:['talk','talks','discussion','discussions','debat','debats'],
  public:['public','publics','publique','publiques','podcast','podcasts'],
  moment:['moment','moments'],
  media:['video','videos','photo','photos'],
  envoi:['televersement','upload','envoyer','envoi','publier','publication','bloque','bloquee','bloquees','interrompu','interrompue'],
  terminer:['termine','terminee','terminer','terminee','termine', 'terminait'],
  modifier:['modifier','modifie','modification','changer','change','changement','corriger','correction','corrige'],
};
const ALIAS=new Map(Object.entries(GROUPS).flatMap(([k,arr])=>arr.map(a=>[a,k])));
function strip(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/[^a-z0-9]+/g,' ').trim();}
function rawTokens(s){return strip(s).split(/\s+/).filter(Boolean);}
function canon(token){if(ALIAS.has(token))return ALIAS.get(token);return token.replace(/(ements|ement|euses|euse|iques|ique|ations|ation|tions|tion|sses|sses|es|s)$/,'').replace(/(er|ez|ee)$/,'');}
function tokens(s){return rawTokens(s).filter(t=>t.length>1&&!STOP.has(t)).map(canon).filter(t=>t.length>1);}
function keywordSet(s){return new Set(tokens(s));}
const PRODUCT_PATTERNS={places:/pixxle places|business manager|\brestaurant\b|\bcommerce\b|\betablissement\b|\bfiche\b|\bcarte\b|\bhoraires\b|\bqr\b/i,me:/pixxle me\b|\bmot de passe\b|\bconnexion sans\b/i,echo:/\becho\b|\bon air\b|\btalks?\b/i,memories:/memories|\bmoment\b|\btelevers|\bupload\b/i};
function productOf(s){for(const [p,pattern] of Object.entries(PRODUCT_PATTERNS)){if(pattern.test(strip(s)))return p;}return null;}
function intentOf(q){const words=new Set(tokens(q));if(words.has('tarif'))return 'price';if(words.has('multiple'))return 'multiple';if(/combien|maximum|minimum|limite|nombre (maximal|maximum)/i.test(strip(q)))return 'quantity';if(/peut on|est ce compatible|compatible avec|autorise|pris en charge/i.test(strip(q)))return 'possibility';if(/pourquoi|probleme|impossible|ne fonctionne|n arrive|introuvable|bloque|pas visible|pas trouve|pas appara|se termine jamais|ne se termine|interrompu/i.test(strip(q)))return 'trouble';if(/difference|differen|qu est ce|c est quoi|signifie/i.test(strip(q)))return 'definition';if(/comment|etapes|faire|ajouter|modifier|activer|utiliser|publier|envoyer/i.test(strip(q)))return 'how';return 'general';}
const BOOST={price:['cout','tarif','gratuit'],multiple:['plusieurs','multiple'],trouble:['verification','verifier','interrompu','probleme','expir','visibilite'],definition:['difference','quand','choisir'],how:['etape','comment','utiliser','mettre','modifier']};
function wordsOverlap(a,b){let count=0;for(const v of a)if(b.has(v))count++;return count;}
function sentenceSplit(p){return p.match(/[^.!?\n]+[.!?]?/g)?.map(x=>x.trim()).filter(Boolean)||[];}

export class SenseLab {
  constructor(pack){this.docs=pack.documents;this.blocks=this.docs.flatMap(d=>d.blocks.map((b,index)=>({id:`${d.id}#${index}`,source:d.source,title:d.title,topic:d.topic,heading:b.heading,kind:b.kind,text:b.text,doc:d.id,index})));this.history=[];this.context={topic:null,doc:null,subjects:[]};this.index=this.blocks.map(b=>{const text=`${b.title} ${b.heading} ${b.text}`;const t=tokens(text);return {b,t,all:new Set(t),freq:new Map(t.map(v=>[v,t.filter(x=>x===v).length]))};});this.df=new Map();for(const rec of this.index){for(const token of rec.all)this.df.set(token,(this.df.get(token)||0)+1);}this.avgLen=this.index.reduce((n,r)=>n+r.t.length,0)/this.index.length;}
  _query(q){const explicit=productOf(q);const intent=intentOf(q);const qtok=new Set(tokens(q));let topic=explicit||this.context.topic;
    // A short follow-up keeps topic and subject; an explicit topic change overrides it.
    if(!explicit && this.context.doc && (qtok.size<5||intent==='price'||intent==='multiple')){
      for(const s of this.context.subjects)qtok.add(s);
    }
    // Query-driven focus: price/multiple questions are short and need intent tags.
    return {topic,explicit,intent,qtok};
  }
  _score(rec,query){const {b,t,all,freq}=rec;const N=this.index.length;const qtokens=[...query.qtok];let bm25=0,matched=0;
    for(const term of qtokens){const tf=freq.get(term)||0;if(!tf)continue;matched++;
      const df=this.df.get(term)||0;const idf=Math.log(1+(N-df+.5)/(df+.5));const k=1.35;const norm=tf+(k*(.25+.75*t.length/this.avgLen));bm25+=idf*tf*(k+1)/norm;
    }
    if(!matched)return null;
    const title=keywordSet(b.title),heading=keywordSet(b.heading);
    const headerHits=wordsOverlap(query.qtok,title),headingHits=wordsOverlap(query.qtok,heading);
    let score=bm25+headerHits*.8+headingHits*1.8;
    const boost=(BOOST[query.intent]||[]).map(canon);
    if(boost.some(x=>heading.has(x)))score+=2.5;
    if(query.intent==='how'&&b.kind==='steps')score+=1.1;
    if(query.intent==='trouble'){
      const labels=keywordSet(`${b.title} ${b.heading}`);
      if(labels.has('visibilite')||labels.has('envoi')||/v.rification|interrompu/i.test(strip(b.heading))) score+=4.5;
      if(b.kind==='steps' && !/v.rification|interrompu/i.test(strip(b.heading)))score-=4.0;
    }
    if(query.topic&&b.topic!==query.topic)score-=10;
    if(b.doc===this.context.doc&&!query.explicit)score+=.5;
    return {b,score:Number(score.toFixed(3)),matched,total:query.qtok.size};
  }
  ask(question){const q=String(question||'').trim();if(!q) return {type:'clarification',answer:'Quelle est votre question ?',sources:[],trace:{reason:'empty'}};
    const parsed=this._query(q);const ranking=this.index.map(r=>this._score(r,parsed)).filter(Boolean).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
    const top=ranking[0];
    const trace={question:q,topic:parsed.topic,intent:parsed.intent,normalized:[...parsed.qtok],candidates:ranking.slice(0,5).map(x=>({source:x.b.source,heading:x.b.heading,score:x.score,matched:x.matched}))};
    // Refuse unknown, very weak retrieval, or topic-irrelevant hits.
    const docText=this.blocks.filter(b=>b.doc===top?.b.doc).map(b=>b.text+' '+b.heading+' '+b.title).join(' ');
    const docTokens=keywordSet(docText);
    const nonGeneric=[...parsed.qtok].filter(x=>!new Set(['pixxle','places','business','manager','echo','memories','me','mot','passe','air']).has(x));
    const covered=nonGeneric.length ? wordsOverlap(new Set(nonGeneric),docTokens)/nonGeneric.length : 0;
    const numberDemand=/combien|maximum|minimum|limite|nombre (maximal|maximum)/i.test(strip(q));
    const numberEvidence=/\b\d+\b|\bmaximum\b|\bminimum\b|\blimite\b|\billimit|jusqu a/i.test(docText);
    const hasPrice=docTokens.has('tarif');
    const genericPossibility=new Set(['peut','possible','compatible','business','manager','pixxle','places','me','echo']);
    const targetTerms=[...parsed.qtok].filter(t=>!genericPossibility.has(t));
    const possibilityEvidence=ranking.slice(0,5).some(x=>targetTerms.some(t=>keywordSet(x.b.text).has(t))&&/\b(compatible|compatibles|fonctionne|fonctionnent|pris en charge|autorise|autoris[eé]e?s?|possible|possibles|prend en charge)\b/i.test(x.b.text));
    const evidenceOK=(!numberDemand||numberEvidence)&&(parsed.intent!=='possibility'||possibilityEvidence);
    if(!top||top.score<1.5||top.matched===0||(parsed.topic&&top.b.topic!==parsed.topic)||covered<0.56||(parsed.intent==='price'&&!hasPrice)||!evidenceOK){
      return {type:'unknown',answer:'Je ne trouve pas d’information suffisamment fiable dans la documentation disponible pour répondre à cette question. Pouvez-vous préciser le produit ou votre besoin ?',sources:[],trace:{...trace,reason:'insufficient or unsupported evidence',coverage:Number(covered.toFixed(2)),numberEvidence,hasPrice}};
    }
    // Strong evidence is selected from one article; no cross-article synthesis in this baseline.
    const bestDoc=top.b.doc;
    const same=ranking.filter(x=>x.b.doc===bestDoc);
    const main=top.b;
    let selected=[main];
    // Include the procedural steps when asking 'how', but only when there is relevant evidence.
    if(parsed.intent==='how'&&main.kind!=='steps'){
      const steps=this.blocks.find(b=>b.doc===bestDoc && b.kind==='steps');
      if(steps&&steps.id!==main.id)selected.push(steps);
    }
    if(main.kind==='steps'&&parsed.intent==='how'){
      const lead=this.blocks.find(b=>b.doc===bestDoc&&b.heading==='Introduction');if(lead)selected.unshift(lead);
    }
    selected=[...new Map(selected.map(x=>[x.id,x])).values()].slice(0,2);
    let answer=selected.map(x=>x.text).join('\n\n');
    const sources=selected.map(x=>({article:x.title,file:x.source,section:x.heading,block:x.id}));
    this.history.push({question:q,topic:main.topic,doc:bestDoc,intent:parsed.intent});
    this.context={topic:main.topic,doc:bestDoc,subjects:[...parsed.qtok].filter(x=>['etabliss','moment','voix','adresse','compte','visibilite','public'].includes(x)).slice(0,3)};
    return {type:'answer',answer,sources,trace:{...trace,selected: selected.map(x=>x.id),reason:'excerpts directly from source passages'}};
  }
  reset(){this.history=[];this.context={topic:null,doc:null,subjects:[]};}
}
