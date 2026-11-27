/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {Match,Proposition,QuestionFrame} from './types';
export class EvidenceMatcher{
  match(frame:QuestionFrame,claims:Proposition[]):Match[]{return frame.properties.map(property=>{
    const related=claims.filter(c=>!frame.subject||c.subject.toLocaleLowerCase('fr').includes(frame.subject.toLocaleLowerCase('fr'))||frame.subject.toLocaleLowerCase('fr').includes(c.subject.toLocaleLowerCase('fr')));
    const ev=related.filter(c=>c.property===property||(property==='printer_compatibility'&&c.property==='printability'));
    if(property==='rationale'){const claim=related.find(c=>c.property==='workspace_limit');if(claim)return {property,state:'insufficient',evidence:[claim],reasoning:'La documentation fixe un plafond de trois espaces, mais elle n’en explique pas la raison.'};return {property,state:'insufficient',evidence:[]};}
    if(property==='aggregate_collaborators'){const limit=related.find(c=>c.property==='collaborators_per_workspace');const spaces=frame.spaceCount;if(limit&&spaces!==undefined)return {property,state:'insufficient',evidence:[limit],reasoning:`Calcul théorique : ${spaces} espaces × ${limit.value} places par espace = ${spaces*Number(limit.value)} places théoriques. La documentation ne dit pas si les mêmes personnes peuvent être comptées dans plusieurs espaces.`};if(limit)return {property,state:'insufficient',evidence:[limit],reasoning:`Chaque espace peut accueillir ${limit.value} collaborateurs. Le total dépend du nombre d’espaces que vous souhaitez compter.`};}
    if(!ev.length)return {property,state:'insufficient',evidence:[]};
    if(property==='printer_compatibility')return {property,state:'insufficient',evidence:ev,reasoning:'La mention de l’impression n’établit pas la compatibilité avec toutes les imprimantes.'};
    if(property==='workspace_limit'&&frame.quantity!==undefined){const limit=ev.find(c=>typeof c.value==='number');if(limit&&frame.quantity>Number(limit.value))return {property,state:'contradicted',evidence:[limit],reasoning:`La limite documentée est ${limit.value} espaces; la demande porte sur ${frame.quantity}.`};if(limit&&frame.quantity<=Number(limit.value))return {property,state:'supported',evidence:[limit],reasoning:`${frame.quantity} espaces respectent la limite documentée de ${limit.value}.`};}
    if(property==='range_estimate')return {property,state:'supported',evidence:ev,reasoning:ev[0].qualifier};
    return {property,state:'supported',evidence:ev};});}
}
