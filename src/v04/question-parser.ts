/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {QuestionFrame,Property} from './types';
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[’']/g,' ');
const includes=(s:string,re:RegExp)=>re.test(s);
export class QuestionParser{
  parse(raw:string,state?:{subject?:string;entities?:Record<string,string|number>}):QuestionFrame{
    const q=norm(raw);const properties:Property[]=[];
    const numberWords:Record<string,number>={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10};
    const toNum=(x:string)=>numberWords[x]??Number(x);
    const quantityToken=q.match(/\b(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\b/)?.[1];
    const quantity=quantityToken?toNum(quantityToken):undefined;
    const spacesToken=q.match(/\b(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+espaces?\b/)?.[1];
    const spaceCount=spacesToken?toNum(spacesToken):undefined;
    if(includes(q,/imprim|imprimante/))properties.push(includes(q,/compatible|fonctionne avec|toutes les/)?'printer_compatibility':'printability');
    if(includes(q,/portee|distance|metres|mètres/))properties.push('range_estimate');
    if(includes(q,/pourquoi|quelle raison|raison de/))properties.push('rationale');
    if(includes(q,/collabor|personnes?|utilisateurs?|inviter/))properties.push(spaceCount!==undefined||includes(q,/au total|ensemble/)?'aggregate_collaborators':'collaborators_per_workspace');
    if(includes(q,/espaces?|workspace/)&&!properties.includes('aggregate_collaborators')&&!includes(q,/chaque espace/)&&!includes(q,/par espace/))properties.push('workspace_limit');
    if(includes(q,/gratuit|cout|prix|payant|payer/)&&!properties.includes('workspace_limit'))properties.push('pricing');
    if(includes(q,/stock|go de|fichiers?/))properties.push('storage_limit');
    if(includes(q,/partage public|partager publiquement/))properties.push('public_sharing');
    if(includes(q,/ajouter|creer|creer une fiche|enregistrer/))properties.push('registration');
    const uniq=[...new Set(properties)];
    const subject=includes(q,/cloud ?box/)?'CloudBox':includes(q,/echo on air/)?'Echo on Air':includes(q,/qr code/)?'QR code':includes(q,/pixxle places|etablissement|restaurant/)?'Pixxle Places':state?.subject||'';
    const followUp=/^(et |donc |alors |et si |et combien|et c est|ça |cela |du coup)/i.test(norm(raw).trim());
    const contextualSpaces=typeof state?.entities?.spaceCount==='number'?state.entities.spaceCount:undefined;
    return {raw,subject,properties:uniq.length?uniq:['general'],quantity,spaceCount:spaceCount??(includes(q,/au total|ensemble/)?contextualSpaces:undefined),quantifier:includes(q,/toutes?\b|tous\b|maximum|au plus|jusqu a/)?'all':quantity!==undefined?'exact':undefined,followUp,unresolved:!subject&&!state?.subject};
  }
}
