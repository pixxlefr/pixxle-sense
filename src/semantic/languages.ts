/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Language adapters map surface forms to shared concepts, never to canned answers.
 * More adapters may be supplied by SDK hosts. Unmapped words remain constraints. */
export type Intent = 'overview' | 'procedure' | 'reason' | 'delay' | 'cost' | 'quantity' | 'lookup';
export type Messages = {
  clarify: string; missing: string; reasonMissing: string; ambiguous: string;
  overview: (subject: string) => string; overviewEnd: string;
  condition: (quote: string) => string; source: (language: string) => string;
  unsupported: (language: string) => string;
};
export type LanguageAdapter = {
  id: string; markers?: string[]; stop: string; concepts: Record<string, string[]>;
  phrases?: Record<string, string>; intents: Partial<Record<Intent, RegExp>>;
  reference: RegExp; confirmation: RegExp; denial: RegExp; messages: Messages;
};
export const normalizeText = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ');
export const words = (text: string) => normalizeText(text).match(/[\p{L}\p{N}]+/gu) ?? [];

const fr: LanguageAdapter = {
  id:'fr', markers:['oui','où','ça'],
  stop:'a ai au aux avec ce ceci cela ces cet cette comment dans de des du elle elles en est et eux il ils je l la le les leur lui ma mais me mes moi mon ne nos notre nous on ou par pas pour pourquoi quand que quel quelle quels quelles qui quoi sa se ses si son sur ta te tes ton tu un une vos votre vous y ok oui non peux peut puis pourrais voudrais veux souhaite souhaites souhaiter faire fait dessus aussi expliquer explique presente presentation donne savoir pouvoir dois doit faut c d n t s',
  concepts:{
    application:['application','applications','appli','applis'], add:['ajouter','ajout','creer','creation','mettre','inscrire','referencer'], find:['chercher','cherche','rechercher','recherche','retrouver','trouver'],
    export:['exporter','export','exportation'], account:['compte','comptes'], booking:['reservation','reservations'], cancel:['annuler','annulation'], login:['connecter','connecte','connectez','connexion'],
    business:['magasin','magasins','etablissement','etablissements','restaurant','restaurants','boutique','boutiques','commerce','commerces'],
    photo:['photo','photos','image','images'], member:['collaborateur','collaborateurs','personne','personnes','membre','membres'],
    edit:['modifier','modification','modifications','changer'], hours:['horaire','horaires'], review:['avis','commentaire','commentaires'],
    delete:['supprimer','suppression','effacer'], free:['gratuit','gratuite','gratuitement'], invite:['inviter','invitation'],
    favorite:['favori','favoris'], notification:['notification','notifications'], route:['itineraire','trajet','trajets'],
    map:['carte'], missing:['absent','absente','introuvable'], draft:['brouillon'], published:['publiee','publie','publication'],
    delay:['delai','duree','temps','quand'], quantity:['combien','maximum','limite'], price:['prix','tarif','coute','cout'],
    minute:['minute','minutes'], day:['jour','jours'], hour:['heure','heures'], cost:['euro','euros','payant'],
    validation:['validation'], guarantee:['garantie','garanti'], open:['ouvrir','ouvrez'], then:['puis'], must:['devez','necessaires','necessite'],
  },
  phrases:{'salon de coiffure':'business','cherche a inscrire':'add','chercher a inscrire':'add','cherche a ajouter':'add','chercher a ajouter':'add','cherche a creer':'add','chercher a creer':'add','combien de temps':'delay','comment fonctionne':'overview','ne s affiche pas':'missing','n apparait pas':'missing','ne le trouve pas':'missing'},
  intents:{reason:/\bpourquoi\b/,overview:/\b(explique|expliquer|presente|presentation|fonctionne)\b|c est quoi|qu est ce/,delay:/combien de temps|delai|quand|duree/,cost:/combien.*cout|prix|tarif|coute|payant|gratuit/,quantity:/combien|maximum|limite|jusqu/,procedure:/comment/},
  reference:/\b(et|donc|dessus|cela|ceci|le|la|les|l|en|y)\b/,
  confirmation:/^(oui|exactement|c est ca|tout a fait)(\b|$)/, denial:/^(non|pas du tout)(\b|$)/,
  messages:{clarify:'Sur quel sujet souhaitez-vous de l’aide ?',missing:'Je ne trouve pas de passage suffisamment précis dans la documentation disponible.',reasonMissing:'La documentation disponible ne donne pas la raison de cette règle.',ambiguous:'Plusieurs passages correspondent. Pouvez-vous préciser votre situation ?',overview:s=>`Je peux vous guider dans la documentation disponible pour ${s}. Elle couvre notamment :`,overviewEnd:'Quel sujet souhaitez-vous explorer ?',condition:q=>`Le passage le plus proche concerne une situation particulière. Est-ce votre cas ?\n\n${q}`,source:l=>`Extrait de la documentation (${l}) :`,unsupported:l=>`La langue « ${l} » n’a pas encore d’adaptateur disponible. Je ne peux pas interpréter cette demande de manière fiable.`},
};
const en: LanguageAdapter = {
  id:'en',markers:['yes','why'],stop:'a an the this that these those i my me you your we our it its them they their to of for in on at with and or but not is are be can could would want do does how what which when please there also then yes no explain introduce overview',
  concepts:{application:['app','apps','application','applications'],export:['export','exporting'],account:['account','accounts'],booking:['reservation','reservations','booking','bookings'],cancel:['cancel','cancellation'],login:['login','connect','connection'],add:['add','create','register','list'],find:['find','search','look','locate'],business:['business','businesses','shop','shops','store','stores','restaurant','restaurants','establishment'],photo:['photo','photos','image','images'],member:['member','members','collaborator','collaborators','people'],edit:['edit','change','modify'],hours:['hours','opening'],review:['review','reviews'],delete:['delete','remove','deletion'],free:['free'],invite:['invite'],favorite:['favorite','favorites','favourite','favourites'],notification:['notification','notifications'],route:['route','routes','directions'],map:['map'],missing:['missing','absent'],draft:['draft'],published:['published','publication'],delay:['delay','duration','time'],quantity:['many','maximum','limit'],price:['price','cost','costs'],minute:['minute','minutes'],day:['day','days'],hour:['hour'],cost:['euro','euros','paid'],validation:['validation'],guarantee:['guarantee','guaranteed'],open:['open'],then:['then'],must:['must','need','required']},
  phrases:{'how long':'delay','how much':'price','how does':'overview','how it works':'overview','does not appear':'missing','doesn t appear':'missing','not showing':'missing','cannot find':'missing','can t find':'missing','look for':'find'},
  intents:{reason:/\bwhy\b/,overview:/\b(explain|introduce|overview|works)\b|what is|how does/,delay:/how long|delay|duration|\bwhen\b/,cost:/how much|\b(price|cost|costs|free|paid)\b/,quantity:/how many|maximum|limit/,procedure:/\bhow\b/},
  reference:/\b(and|then|it|its|them|there|that|those)\b/,confirmation:/^(yes|exactly|that s right)(\b|$)/,denial:/^(no|not at all)(\b|$)/,
  messages:{clarify:'What would you like help with?',missing:'I cannot find a sufficiently precise passage in the available documentation.',reasonMissing:'The available documentation does not explain the reason for this rule.',ambiguous:'Several passages match. Could you clarify your situation?',overview:s=>`I can guide you through the available documentation for ${s}. It covers:`,overviewEnd:'Which topic would you like to explore?',condition:q=>`The closest passage describes a specific situation. Is this your case?\n\n${q}`,source:l=>`Documentation excerpt (${l}):`,unsupported:l=>`No language adapter is available for “${l}” yet. I cannot reliably interpret this request.`},
};
const es: LanguageAdapter = {
  id:'es',markers:['sí','cómo','cuánto','añadir'],stop:'a al con como de del el la los las en es esta este esto estos estas mi mis me yo tu tus su sus se por para que cual cuales quien y o pero no un una unos unas puedo puede puedes quiero quisiera hacer lo le les eso ahi tambien si favor explica explicar presenta',
  concepts:{application:['aplicacion','aplicaciones','app','apps'],export:['exportar','exportacion'],account:['cuenta','cuentas'],booking:['reserva','reservas'],cancel:['cancelar','cancelacion','anular'],login:['conectar','conexion'],add:['anadir','agregar','crear','registrar'],find:['buscar','busco','buscarlo','buscarla','encontrar','encontrarlo','encontrarla','localizar'],business:['comercio','comercios','tienda','tiendas','negocio','negocios','restaurante','restaurantes','establecimiento'],photo:['foto','fotos','imagen','imagenes'],member:['colaborador','colaboradores','persona','personas','miembro','miembros'],edit:['modificar','cambiar','editar'],hours:['horario','horarios'],review:['resena','resenas','opinion','opiniones'],delete:['eliminar','borrar','supresion'],free:['gratis','gratuito','gratuita'],invite:['invitar'],favorite:['favorito','favoritos'],notification:['notificacion','notificaciones'],route:['ruta','rutas','itinerario'],map:['mapa'],missing:['ausente','desaparecido'],draft:['borrador'],published:['publicado','publicada','publicacion'],delay:['plazo','tiempo','duracion','cuando'],quantity:['cuantos','cuantas','maximo','limite'],price:['precio','cuesta','coste'],minute:['minuto','minutos'],day:['dia','dias'],hour:['hora','horas'],cost:['euro','euros','pago'],validation:['validacion'],guarantee:['garantia','garantizado'],open:['abrir'],then:['luego'],must:['debe','debes','necesita']},
  phrases:{'cuanto tiempo':'delay','cuanto cuesta':'price','como funciona':'overview','por que':'reason','no aparece':'missing','no encuentro':'missing'},
  intents:{reason:/por que/,overview:/explica|presenta|como funciona|que es/,delay:/cuanto tiempo|plazo|cuando|duracion/,cost:/cuanto cuesta|precio|coste|gratis|gratuito/,quantity:/cuantos|cuantas|maximo|limite/,procedure:/como/},
  reference:/\b(y|entonces|lo|la|los|las|eso|ahi)\b/,confirmation:/^(si|exactamente|asi es)(\b|$)/,denial:/^(no|en absoluto)(\b|$)/,
  messages:{clarify:'¿Sobre qué tema necesita ayuda?',missing:'No encuentro un pasaje suficientemente preciso en la documentación disponible.',reasonMissing:'La documentación disponible no explica el motivo de esta regla.',ambiguous:'Coinciden varios pasajes. ¿Puede precisar su situación?',overview:s=>`Puedo orientarle en la documentación disponible de ${s}. Incluye:`,overviewEnd:'¿Qué tema desea explorar?',condition:q=>`El pasaje más cercano describe una situación concreta. ¿Es su caso?\n\n${q}`,source:l=>`Extracto de la documentación (${l}):`,unsupported:l=>`Todavía no hay un adaptador para «${l}». No puedo interpretar esta solicitud de forma fiable.`},
};
export const defaultLanguageAdapters: readonly LanguageAdapter[] = [fr,en,es];


/** Conversation-only vocabulary evolves independently of persisted corpus terms.
 * Existing published indexes keep their strict derived-data validation. */
export const conversationLanguageAdapters:readonly LanguageAdapter[]=defaultLanguageAdapters.map(a=>({...a,
 stop:a.stop+(a.id==='en'?' where':a.id==='es'?' donde':''),
 reference:a.id==='en'?/\b(and|then|it|its|them|there|this|that|those)\b/:a.id==='fr'?/\b(et|donc|dessus|cela|ceci|cet|cette|le|la|les|l|en|y)\b/:/\b(y|entonces|lo|la|los|las|eso|ahi|esta|este)\b/,
 concepts:{...a.concepts,download:a.id==='fr'?['telecharger','telechargement','installer','installation','installez']:a.id==='en'?['download','downloading','install','installing','installation']:['descargar','descarga','descargue','instalar','instalacion','instale']}
}));

export function languageOf(text: string, adapters: readonly LanguageAdapter[], fallback = 'fr'): LanguageAdapter {
  const input = words(text);
  const raw = new Set(text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
  const scored = adapters.map(adapter => {
    const markers = new Set(words(adapter.stop));
    const vocabulary = new Set(Object.values(adapter.concepts).flatMap(items => items.flatMap(words)));
    const score = (adapter.markers ?? []).filter(m=>raw.has(m)).length * 4 + input.reduce((sum,word) => sum + (vocabulary.has(word) ? 2 : markers.has(word) ? 1 : 0),0);
    return {adapter,score};
  }).sort((a,b) => b.score-a.score || Number(b.adapter.id === fallback)-Number(a.adapter.id === fallback));
  return scored[0]?.score ? scored[0].adapter : adapters.find(a=>a.id===fallback) ?? adapters[0];
}

export function analyzeText(text: string, adapters: readonly LanguageAdapter[], language: LanguageAdapter) {
  let normalized = normalizeText(text);
  // Longest phrase first, with Unicode token boundaries; punctuation stays intact.
  const phrases = adapters.flatMap(a=>Object.entries(a.phrases ?? {})).sort((a,b)=>b[0].length-a[0].length);
  for (const [phrase,concept] of phrases) {
    const escaped = normalizeText(phrase).replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
    normalized = normalized.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,'gu'),` ${concept} `);
  }
  // Each adapter has its own stopwords. Unioning all stopwords would silently
  // erase content words that happen to be function words in another language.
  const stop = new Set(words(language.stop));
  const lexicon = new Map(adapters.flatMap(a=>Object.entries(a.concepts).flatMap(([concept,forms])=>forms.map(form=>[normalizeText(form),concept] as const))));
  const concepts = [...new Set(words(normalized).flatMap(word => stop.has(word) && !lexicon.has(word) ? [] : [lexicon.get(word) ?? word]))];
  const n = normalizeText(text);
  const priorities: Intent[] = ['reason','overview','delay','cost','quantity','procedure'];
  const intent = priorities.find(i=>language.intents[i]?.test(n))
    ?? (concepts.includes('reason') ? 'reason' : concepts.includes('overview') ? 'overview' : concepts.includes('delay') ? 'delay' : concepts.includes('price') ? 'cost' : concepts.includes('quantity') ? 'quantity' : concepts.some(c=>actions.has(c)) ? 'procedure' : 'lookup');
  return { concepts, intent, referential: language.reference.test(n), confirm:language.confirmation.test(n), deny:language.denial.test(n) };
}
export const actions = new Set(['download','export','add','find','edit','delete','invite','open','cancel','login']);
export const questionConcepts = new Set(['delay','quantity','price','overview','reason']);
