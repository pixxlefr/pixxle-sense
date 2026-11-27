/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {Match,QuestionFrame} from './types';
export class ResponseGenerator{
  render(frame:QuestionFrame,matches:Match[]):string{const lines:string[]=[];for(const m of matches){const e=m.evidence[0];if(m.property==='workspace_limit'&&m.state==='contradicted'){lines.push(`Non. La documentation indique jusqu’à ${e?.value} espaces de travail.`);continue;}
      if(m.property==='workspace_limit'&&e&&frame.quantity!==undefined)lines.push(`Oui. ${frame.quantity} espace${frame.quantity>1?'s':''} respecte${frame.quantity>1?'nt':''} la limite documentée de ${e.value}.`);
      else if(m.property==='workspace_limit'&&e)lines.push(`La documentation indique jusqu’à ${e.value} espaces de travail.`);
      else if(m.property==='collaborators_per_workspace'&&e)lines.push(`Chaque espace peut accueillir ${e.value} collaborateurs.`);
      else if(m.property==='aggregate_collaborators'&&m.reasoning)lines.push(m.reasoning.startsWith('Calcul théorique')?m.reasoning:`${m.reasoning} Combien d’espaces souhaitez-vous prendre en compte ?`);
      else if(m.property==='rationale'&&m.reasoning)lines.push(m.reasoning);
      else if(m.property==='storage_limit'&&e)lines.push(`L’offre gratuite permet de conserver ${e.value} ${e.unit} de fichiers.`);
      else if(m.property==='public_sharing'&&e)lines.push(`Le partage public est réservé aux abonnements payants.`);
      else if(m.property==='printer_compatibility'&&m.evidence.length)lines.push(`La documentation indique que le QR code peut être imprimé, mais elle ne précise pas sa compatibilité avec toutes les imprimantes.`);
      else if(m.property==='range_estimate'&&e)lines.push(`La portée indiquée est de ${e.value} ${e.unit}. C’est une estimation, pas une garantie.`);
      else if(m.property==='registration'&&e)lines.push(`La documentation indique que vous pouvez ajouter plusieurs établissements dans votre espace Business Manager.`);
      else if(m.property==='pricing'&&e)lines.push(`La création de la fiche et le référencement de base sont gratuits; des options de visibilité payantes peuvent être proposées.`);
      else if(m.state==='insufficient'&&m.property==='printer_compatibility')lines.push(`La documentation ne précise pas si le QR code est compatible avec toutes les imprimantes.`);
      else if(m.state==='insufficient')lines.push(`La documentation consultée ne précise pas ${this.humanProperty(m.property)}.`);
    }
    if(!lines.length)return frame.unresolved?'De quel service parlez-vous ?':'Je ne trouve pas de preuve documentaire suffisante pour répondre.';
    return [...new Set(lines)].join(' ');}
  private humanProperty(p:string){return ({aggregate_collaborators:'si les places se cumulent entre les espaces',collaborators_per_workspace:'le nombre de collaborateurs par espace',workspace_limit:'le nombre maximal d’espaces',range_estimate:'la portée exacte'} as Record<string,string>)[p]||'cette information';}
}
