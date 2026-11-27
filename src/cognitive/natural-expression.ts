/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {DiscoursePlan,PersonalityProfile} from './types';
export class NaturalExpression{
  constructor(private profile:PersonalityProfile={tone:'friendly',language:'fr',style:'natural',verbosity:'adaptive',conversation:'reserved'}){}
  compose(plan:DiscoursePlan,partial=false):string{
    if(!plan.points.length)return partial?'Je n’ai trouvé qu’une partie des informations nécessaires dans la documentation.':'Je ne trouve pas de passage documentaire suffisamment précis pour répondre.';
    const prefix=plan.opening==='greet'?(this.profile.tone==='friendly'?'Bonjour ! Bien sûr. ':'Bonjour. '):plan.opening==='acknowledge'?(this.profile.tone==='friendly'?'Bien sûr. Voici une présentation simple, d’après la documentation : ':'Voici une présentation simple, d’après la documentation : '):plan.speechAct==='instruct'?'Voici les indications documentées pour cette opération : ':'';
    const parts=plan.points.map(p=>p.text);
    const tail=partial?'\n\nLa documentation consultée ne précise pas les autres éléments de votre demande.':'';
    const body=parts.length>1?`\n\n${parts.join('\n\n')}`:parts[0];
    return prefix+body+tail;
  }
}
