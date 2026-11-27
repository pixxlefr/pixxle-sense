/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** A small compositional grammar, not a statistical language model.
 * Slots are matched independently: event verb, object and explicit coreference.
 * Unknown object qualifiers survive for downstream evidence matching.
 */
export type ReportedEvent={verb:string;object:string};
export function readReportedEvent(text:string,verbs:readonly string[],hasSymptom:boolean):ReportedEvent|undefined {
  const verb=`(${verbs.join('|')})`;
  const active=new RegExp(`^(?:j ai|nous avons|on a|i(?: have)?|we(?: have)?|he|hemos)\\s+(?:bien |just |already |deja )?${verb}\\s+(.+)`,'u');
  const passive=new RegExp(`^(?:mon|ma|notre|le|la|my|our|the|mi|nuestro)\\s+(.+?)\\s+(?:a ete|was|has been|ha sido)\\s+${verb}\\b`,'u');
  const direct=active.exec(text);
  if(direct)return {verb:direct[1],object:direct[2]};
  const received=passive.exec(text);
  if(received)return {verb:received[2],object:received[1]};
  // A temporal clause can precede an explicit event. An initial "if" never can.
  const temporal=/^(?:ca fait|cela fait) [^,;.!?]+? que (.+)$/.exec(text);
  const afterTime=temporal&&active.exec(temporal[1]);
  if(afterTime)return {verb:afterTime[1],object:afterTime[2]};
  // Resolve l' only against a possessive subject of the reported problem.
  // Separate clauses may change word order, but may not introduce a new object.
  if(!hasSymptom)return;
  const subject=/^(?:mon|ma|notre) (.+?) (?:est|reste)\b/.exec(text);
  if(!subject)return;
  const references=[...text.matchAll(new RegExp(`(?:,|;|alors que)\\s*je l ai ${verb}\\b`,'gu'))];
  if(references.length!==1)return;
  return {verb:references[0][1],object:subject[1]};
}
