/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {readReportedEvent} from './reported-event';
import {analyzeText, normalizeText, actions, questionConcepts} from './languages';
import type {LanguageAdapter} from './languages';
import type {EvidenceSpan} from './types';

type Operation = 'add'|'edit'|'export'|'delete'|'claim'|'submit'|'send';
type Symptom = 'not_visible'|'not_received';
export type Elapsed = {precision:'exact'|'relative'|'approximate'; hours?:number; expression:string};
/** User reports are conversation state, never verified facts about a live account. */
export type SupportSituation = {
  origin:'user_report'; operation:Operation; targets:string[]; symptom:Symptom;
  location?:'map'; elapsed?:Elapsed; clock:'operation'|'validation';
  awaiting?:'elapsed'|'validation'; validation?:'unconfirmed'|'unknown';
};
export type SupportReasoning = {
  outcome:'within_bound'|'beyond_bound'|'uncertain_time'|'missing_elapsed'|'missing_condition'|'missing_rule'|'conflicting_rules'|'unsupported_rule';
  rule?:{maximumHours:number; clock:'operation'|'validation'};
};
export type SupportPassage = {title:string; evidence:EvidenceSpan; terms:string[]; titleTerms:string[]};
type Rule = {passage:SupportPassage; operation?:Operation; maximumHours?:number; hasDuration:boolean; calendarUncertain:boolean; conditional:boolean; validationClock:boolean; validationRequired:boolean};
export type SupportDecision = {clarification?:{choices:Array<{label:string;question:string}>};status:'answered'|'ambiguous'|'not_found'; answer:string; passages:SupportPassage[]; reasoning:SupportReasoning};

const numbers:Record<string,number>={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,one:1,two:2,three:3,four:4,five:5,seven:7,eight:8,nine:9,ten:10,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
const amount='(?:\\d+(?:[.,]\\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|one|two|three|four|five|six|seven|eight|nine|ten|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)';
const unit='(?:minutes?|min|heures?|hours?|horas?|h|jours?|days?|dias?)';
const quantity=new RegExp(`\\b(${amount})\\s*(${unit})(?![\\p{L}\\p{N}])`,'gu');
const businessCalendar=/\b(?:jours? (?:ouvres|ouvrables)|(?:business|working) days?|dias? (?:habiles|laborables))\b/;
const hours=(value:string,unit:string)=> (numbers[value]??Number(value.replace(',','.'))) * (/^(?:minute|min)/.test(unit)?1/60:/^(?:jour|day|dia)/.test(unit)?24:1);

function elapsedFrom(text:string):Elapsed|undefined {
  const n=normalizeText(text);
  const matches=[...n.matchAll(quantity)];
  // Multiple times may refer to different events; never silently choose one.
  if(matches.length===1){
    const m=matches[0], h=hours(m[1],m[2]);
    if(n[m.index!-1]==='-')return;
    if(!Number.isFinite(h)||h<0)return;
    const approximate=/\b(?:environ|presque|plus de|moins de|au moins|about|almost|over|less than|at least|aproximadamente|casi|mas de|menos de)\b/.test(n);
    if(businessCalendar.test(n))return {precision:'relative',expression:m[0]};
    return {precision:approximate?'approximate':'exact',hours:h,expression:m[0]};
  }
  if(/\b(?:hier|yesterday|ayer|aujourd hui|today|hoy|semaine derniere|last week|semana pasada)\b/.test(n))return {precision:'relative',expression:n.match(/\b(?:hier|yesterday|ayer|aujourd hui|today|hoy|semaine derniere|last week|semana pasada)\b/)![0]};
  return;
}

const verbOperations:Record<string,Operation>={ajoute:'add',cree:'add',inscrit:'add',enregistre:'add',added:'add',created:'add',registered:'add',anadido:'add',creado:'add',registrado:'add',modifie:'edit',edited:'edit',modified:'edit',modificado:'edit',exporte:'export',exported:'export',exportado:'export',supprime:'delete',deleted:'delete',eliminado:'delete',revendique:'claim',claimed:'claim',reclamado:'claim',soumis:'submit',submitted:'submit',envoye:'send',sent:'send',enviado:'send'};
const symptomOf=(n:string):Symptom|undefined=>{
  if(/(?:n apparait|ne s affiche|ne le vois|ne la vois|ne le trouve|ne la trouve) (?:toujours |encore )?pas|(?:still )?(?:does not|doesn t) (?:appear|show)|(?:still )?not (?:visible|showing)|cannot (?:see|find)|can t (?:see|find)|(?:todavia |aun )?no (?:aparece|se muestra|lo veo|la veo)/.test(n))return 'not_visible';
  if(/(?:n ai|n avons) (?:toujours |encore )?pas recu|(?:have not|haven t|has not|hasn t|did not|didn t) (?:yet |still )?received?|(?:todavia |aun )?no (?:he |hemos )?recibido/.test(n))return 'not_received';
};

/** Finite FR/EN/ES constructions, not a claim of general language understanding. */
export function understandSupportSituation(text:string, previous:SupportSituation|undefined, adapters:readonly LanguageAdapter[], language:LanguageAdapter, scope:string[]):SupportSituation|undefined {
  const n=normalizeText(text).trim();
  const symptom=symptomOf(n)??(/\b(?:introuvable|invisible|absent|absente)\b/.test(n)?'not_visible':undefined);
  const event=readReportedEvent(n,Object.keys(verbOperations),Boolean(symptom));
  if(event&&symptom){
    const operation=verbOperations[event.verb];
    const object=event.object.split(/[,;.!?]|\b(?:mais|but|pero|depuis|since|hace|hier|yesterday|ayer|aujourd hui|today|hoy|il y a|a l instant|just now)\b/)[0]
      .replace(new RegExp(`\\b${amount}\\s*${unit}.*$`,'u'),'').trim();
    const contextualObject=operation==='add'&&/\b(?:carte|map|mapa|places)\b/.test(n)?object.replace(/\bfiche\b/g,'etablissement'):object;
    const targets=analyzeText(contextualObject,adapters,language).concepts.filter(t=>!actions.has(t)&&!questionConcepts.has(t)&&!scope.includes(t));
    if(!targets.length)return;
    return {origin:'user_report',operation,targets,symptom,location:/\b(?:carte|map|mapa)\b/.test(n)?'map':undefined,elapsed:elapsedFrom(n),clock:'operation'};
  }
  if(!previous)return;
  if(previous.awaiting==='validation'&&/^(?:non[, ]*)?(?:je n ai (?:recu aucune|pas recu de) confirmation|pas encore|no confirmation|i have not received (?:any )?confirmation|no he recibido confirmacion)[.!? ]*$/.test(n))return {...previous,validation:'unconfirmed'};
  if(previous.awaiting==='validation'&&/^(?:je ne sais pas si la validation a ete confirmee|i do not know whether validation was confirmed|no se si la validacion fue confirmada)[.!? ]*$/.test(n))return {...previous,validation:'unknown'};
  // Only an explicit, bounded follow-up can borrow the previous situation.
  const validation=/^(?:oui[, ]+)?(?:(?:la validation|la confirmation) (?:a eu lieu|a ete effectuee|date de)|elle a ete validee|il a ete valide|it was approved|it has been approved|the approval (?:took place|was completed)|la validacion (?:tuvo lugar|se completo)|fue aprobado|fue aprobada)\b/.test(n);
  const temporal=/^(?:et |donc |and |so |y |entonces )?(?:depuis|apres|au bout de|cela fait|ca fait|il y a|after|it has been|it s been|since|hace|despues de|llevo)\b/.test(n);
  if(validation){return {...previous,clock:'validation',elapsed:elapsedFrom(n),awaiting:undefined,validation:undefined};}
  if(temporal){
    // Don't inherit a topic into "after 2 days, how do I delete my account?".
    const residue=n.replace(new RegExp(`\\b${amount}\\s*${unit}`,'gu'),'').replace(/\b(?:et|donc|and|so|y|entonces|depuis|apres|au bout de|cela fait|ca fait|il y a|after|it has been|it s been|since|hace|despues de|llevo|hier|yesterday|ayer|toujours|encore|still|todavia|aun|c est normal|est ce normal|is that normal|is it normal|es normal|maintenant|now|ahora)\b/g,'').replace(/[\s?!.,:;]+/g,'');
    if(residue)return;
    return {...previous,elapsed:elapsedFrom(n),awaiting:undefined};
  }
  return;
}

function operationOf(title:string,quote:string):Operation|undefined {
  const patterns:Array<[Operation,RegExp]>=[['claim',/\b(?:revendiqu\w*|revendic\w*|claim\w*|reclam\w*)\b/],['add',/\b(?:ajout\w*|creer|creation|cree|inscri\w*|add\w*|creat\w*|register\w*|anad\w*|agreg\w*|crear|creacion|registr\w*)\b/],['edit',/\b(?:modifi\w*|edit\w*|chang\w*|cambi\w*)\b/],['export',/\bexport\w*\b/],['delete',/\b(?:supprim\w*|delet\w*|elimin\w*)\b/],['submit',/\b(?:soumis\w*|soumission|submit\w*)\b/],['send',/\b(?:envoy\w*|envoi|sent|send\w*|envi(?:ar|ad[oa]s?|o|a|amos|e|en))\b/]];
  // Last section heading distinguishes "Ajouter ou revendiquer — Revendiquer".
  const heading=normalizeText(title.split(' — ').at(-1)!);
  const headingMatches=patterns.filter(([,re])=>re.test(heading));
  const bodyMatches=patterns.filter(([,re])=>re.test(normalizeText(quote)));
  // A different operation in the body must not borrow a parent heading's SLA.
  if(headingMatches.length===1&&bodyMatches.some(([op])=>op!==headingMatches[0][0]))return;
  if(headingMatches.length===1)return headingMatches[0][0];
  if(headingMatches.length>1)return bodyMatches.length===1?bodyMatches[0][0]:undefined;
  return bodyMatches.length===1?bodyMatches[0][0]:undefined;
}

function compileRule(passage:SupportPassage):Rule {
  const n=normalizeText(passage.evidence.quote);
  const durations=[...n.matchAll(quantity)];
  let maximumHours:number|undefined;
  if(durations.length===1){
    const m=durations[0],prefix=n.slice(Math.max(0,m.index!-45),m.index!);
    if(/(?:jusqu a|au maximum|maximum de|sous|dans(?: un delai de)?|within|up to|at most|hasta|en un maximo de)\s*$/.test(prefix)&&!/(?:minimum|au moins|at least|al menos|environ|about|aproximad)/.test(n))maximumHours=hours(m[1],m[2]);
  }
  const validationClock=/(?:apres|after|tras|despues de)\s+(?:(?:la|l|the|su)\s+)?(?:validation|verification|confirmation|approv\w*|validacion|verificacion|confirmacion)/.test(n);
  const operation=operationOf(passage.title,passage.evidence.quote);
  const unknownClock=[...n.matchAll(/\b(?:apres|after|tras|despues de)\s+([^,.]+)/g)].some(m=>{
    const event=m[1].replace(/^(?:(?:la|le|l|the|su|el)\s+)+/,'');
    if(new RegExp(`^(?:${amount}\\s*${unit}|un minimum de|a minimum of|al menos)`,'u').test(event))return false;
    return !/^(?:validation|verification|confirmation|approv\w*|validacion|verificacion|confirmacion)\b/.test(event)&&operationOf('',event)!==operation;
  });
  return {passage,operation,maximumHours,hasDuration:durations.length>0,
    calendarUncertain:businessCalendar.test(n),validationClock,
    validationRequired:/\b(?:valid\w*|approv\w*)\b/.test(n)&&/\b(?:indispensable|necessaire|required|essential|must|devez|doit|necesario|debe)\b/.test(n),
    conditional:unknownClock||/\b(?:si|lorsque|quand|if|when|unless|sauf|cuando|excepto)\b/.test(n)};
}

const messages={
  fr:{within:'Le temps que vous indiquez reste dans la limite documentée. Cela ne confirme pas l’état réel de votre dossier.',beyond:'Le temps que vous indiquez dépasse la limite documentée. Cela ne permet pas d’en déterminer la cause ni de confirmer l’état de votre dossier.',uncertain:'Pour comparer votre attente au délai indiqué, il me faut une durée plus précise. Depuis combien d’heures attendez-vous ?',elapsed:'Depuis combien de temps attendez-vous ?',validation:'Le délai cité commence après validation, vérification ou confirmation. L’ajout seul ne permet pas de dater ce point de départ. Avez-vous reçu cette confirmation, et depuis quand ?',condition:'Cette règle comporte une condition. Pouvez-vous préciser si elle correspond à votre situation ?',unsupported:'La documentation ne donne pas de délai applicable à votre situation. Je ne peux donc pas vous dire si cette attente est normale.',conflict:'Plusieurs règles peuvent correspondre, avec des délais ou conditions différents. Pouvez-vous préciser votre situation ?',missing:'Je ne trouve pas de règle de délai suffisamment précise pour cette opération et ce problème dans la documentation disponible.',source:'Règle documentée'},
  en:{within:'The time you report is within the documented limit. This does not confirm the actual status of your request.',beyond:'The time you report exceeds the documented limit. This does not establish the cause or confirm the status of your request.',uncertain:'The time reference does not allow a reliable comparison with the documented delay. Exactly how many hours have you been waiting?',elapsed:'How long have you been waiting?',validation:'The documented delay starts after validation, verification or approval. The original action does not date that starting point. Have you received that confirmation, and when?',condition:'This rule has a condition. Could you clarify whether it matches your situation?',unsupported:'This passage does not provide a directly comparable time limit. I cannot conclude whether your wait is normal.',conflict:'Several rules may apply, with different delays or conditions. Could you clarify your situation?',missing:'I cannot find a sufficiently precise delay rule for this operation and problem in the available documentation.',source:'Documented rule'},
  es:{within:'El tiempo que indica está dentro del límite documentado. Esto no confirma el estado real de su solicitud.',beyond:'El tiempo que indica supera el límite documentado. Esto no permite determinar la causa ni confirmar el estado de su solicitud.',uncertain:'La referencia temporal no permite una comparación fiable con el plazo documentado. ¿Cuántas horas lleva esperando exactamente?',elapsed:'¿Cuánto tiempo lleva esperando?',validation:'El plazo citado empieza después de la validación, verificación o confirmación. La acción inicial no permite fechar ese momento. ¿Ha recibido esa confirmación y cuándo?',condition:'Esta regla contiene una condición. ¿Puede precisar si corresponde a su situación?',unsupported:'Este pasaje no proporciona un límite de tiempo directamente comparable. No puedo concluir si la espera es normal.',conflict:'Pueden corresponder varias reglas, con plazos o condiciones diferentes. ¿Puede precisar su situación?',missing:'No encuentro una regla de plazo suficientemente precisa para esta operación y este problema en la documentación disponible.',source:'Regla documentada'},
};

/** Rules are compiled once from ordinary source passages, never from test labels. */
export class SupportSituationReasoner {
  private readonly rules:Rule[];
  constructor(passages:SupportPassage[]){this.rules=passages.map(compileRule);}
  respond(situation:SupportSituation,language:string,scope:string[]=[]):SupportDecision {
    const m=messages[language as keyof typeof messages]??messages.fr;
    const selected=this.rules.filter(rule=>{
      if(!rule.hasDuration&&!rule.validationRequired&&!rule.validationClock)return false;
      if(rule.operation!==situation.operation||!situation.targets.every(t=>rule.passage.terms.includes(t)))return false;
      const n=normalizeText(rule.passage.evidence.quote);
      return situation.symptom==='not_visible'?/\b(?:carte|map|mapa|visib\w*|apparai\w*|affich\w*|aparec\w*|mostrar\w*)\b/.test(n):/\b(?:reception|recev\w*|recu|receive\w*|delivery|delivered|recibir\w*|recib\w*)\b/.test(n);
    });
    const unique=[...new Map(selected.map(r=>[r.passage.evidence.quote,r])).values()];
    const validationChoices=()=>({choices:language==='en'?[
      {label:'Yes, validation was confirmed',question:'It was approved.'},
      {label:'No confirmation received',question:'I have not received any confirmation.'},
      {label:'I do not know',question:'I do not know whether validation was confirmed.'},
    ]:language==='es'?[
      {label:'Sí, la validación fue confirmada',question:'La validación se completó.'},
      {label:'No he recibido confirmación',question:'No he recibido confirmación.'},
      {label:'No lo sé',question:'No sé si la validación fue confirmada.'},
    ]:[
      {label:'Oui, la validation a été confirmée',question:'La validation a été effectuée.'},
      {label:'Je n’ai reçu aucune confirmation',question:'Je n’ai reçu aucune confirmation.'},
      {label:'Je ne sais pas',question:'Je ne sais pas si la validation a été confirmée.'},
    ]});
    const decision=(outcome:SupportReasoning['outcome'],status:SupportDecision['status'],message:string,rules:Rule[]=unique):SupportDecision=>({status,answer:message+(rules.length?`\n\n${m.source}\n${rules.map(r=>r.passage.evidence.quote).join('\n\n')}`:''),passages:rules.map(r=>r.passage),reasoning:{outcome}});
    if(!unique.length)return decision('missing_rule','not_found',m.missing);
    if(unique.length>1)return decision('conflicting_rules','ambiguous',m.conflict);
    const rule=unique[0];
    // A prerequisite with no numeric SLA can still explain why an action alone
    // doesn't prove publication, without inventing a time limit.
    if(situation.validation==='unknown')return decision('missing_condition','answered',language==='en'?'Check whether you received validation confirmation. Without that information, this rule cannot establish whether the wait is normal.':language==='es'?'Compruebe si recibió confirmación de la validación. Sin esa información, esta regla no permite determinar si la espera es normal.':'Vérifiez si vous avez reçu une confirmation de validation. Sans cette information, cette règle ne permet pas de déterminer si cette attente est normale.');
    if(rule.validationRequired&&rule.maximumHours===undefined){
      if(situation.clock==='validation')return decision('unsupported_rule','answered',m.unsupported);
      situation.awaiting='validation';
      if(situation.validation==='unconfirmed'){
        const message=language==='en'?'You report that you have not received confirmation. The documentation requires validation before visibility; it gives no publication deadline here.':language==='es'?'Indica que no ha recibido confirmación. La documentación exige validación antes de la aparición; no indica aquí un plazo de publicación.':'Vous indiquez ne pas avoir reçu de confirmation. Une validation est nécessaire avant l’apparition. Sans délai de publication indiqué dans la documentation, je ne peux pas encore vous dire si cette attente est normale.';
        return decision('missing_condition','answered',message);
      }
      const message=language==='en'?'This passage requires validation before visibility. It gives no numeric delay here, so I cannot conclude whether the wait is normal. Have you received confirmation of validation?':language==='es'?'Este pasaje exige validación antes de la aparición. No indica aquí un plazo numérico, por lo que no puedo concluir si la espera es normal. ¿Ha recibido confirmación de la validación?':'Une validation est nécessaire avant l’apparition. La documentation ne précise pas le délai de publication. Avez-vous reçu une confirmation de validation ?';
      return {...decision('missing_condition','ambiguous',message),clarification:validationChoices()};
    }
    if(situation.validation==='unconfirmed'&&rule.validationClock)return decision('missing_condition','answered',language==='en'?'You report no confirmation. The documented delay begins after validation, so it cannot be compared with the time since your original action.':language==='es'?'Indica que no ha recibido confirmación. El plazo documentado empieza después de la validación y no puede compararse con el tiempo desde la acción inicial.':'Vous indiquez ne pas avoir reçu de confirmation. Le délai documenté commence après validation : il ne peut pas être comparé au temps écoulé depuis votre ajout.');
    const titleConstraints=rule.passage.titleTerms.filter(t=>!situation.targets.includes(t)&&!scope.includes(t)&&!actions.has(t)&&!questionConcepts.has(t)&&!['map','published','validation'].includes(t)&&operationOf(t,'')!==situation.operation);
    if(titleConstraints.length)return decision('missing_condition','ambiguous',m.condition);
    if(rule.validationClock&&situation.clock!=='validation'){situation.awaiting='validation';return {...decision('missing_condition','ambiguous',m.validation),clarification:validationChoices()};}
    if(rule.conditional)return decision('missing_condition','ambiguous',m.condition);
    const n=normalizeText(rule.passage.evidence.quote);
    // An unrecognised clock, audience restriction or negative outcome cannot
    // become a universal positive SLA just because a number is present.
    const restricted=/\b(?:pour (?:les? |des? )?(?:clients?|comptes?|offres?|abonnements?|utilisateurs?)|for (?:premium|paid|verified|enterprise)|para (?:clientes|cuentas|usuarios)|a compter de|from receipt|apres reception|after receipt|tras la recepcion)\b/.test(n);
    if(restricted)return decision('missing_condition','ambiguous',m.condition);
    if(rule.maximumHours===undefined||rule.calendarUncertain||symptomOf(n)||/\b(?:aucune garantie|sans garantie|non garanti|not guaranteed|no guarantee|sin garantia|no garantizado)\b/.test(n))return decision('unsupported_rule','answered',m.unsupported);
    if(!situation.elapsed){situation.awaiting=rule.validationClock?'validation':'elapsed';return decision('missing_elapsed','ambiguous',m.elapsed);}
    if(situation.elapsed.precision!=='exact')return decision('uncertain_time','ambiguous',m.uncertain);
    const outcome=situation.elapsed.hours!<=rule.maximumHours?'within_bound':'beyond_bound';
    const response=decision(outcome,'answered',outcome==='within_bound'?m.within:m.beyond);
    response.reasoning.rule={maximumHours:rule.maximumHours,clock:rule.validationClock?'validation':'operation'};
    return response;
  }
}
