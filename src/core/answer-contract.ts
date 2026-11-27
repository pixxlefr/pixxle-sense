/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { QuestionFrame } from './types';

export type AnswerContract = { obligations: Array<{ id: string; property: string; requiredTerms: string[] }>; requiresExplicitQuantity: boolean };

// A deliberately small generic contract. Ambiguous or compound requests remain uncovered;
// the validator will abstain instead of treating a topic match as proof.
export function buildAnswerContract(frame: QuestionFrame): AnswerContract {
  const terms = frame.terms;
  const obligations: AnswerContract['obligations'] = [{ id: 'request', property: frame.kind, requiredTerms: terms }];
  if (frame.kind === 'price' && (terms.some(t => ['etablissement', 'lieu', 'compte', 'article'].includes(t)) || frame.quantity)) {
    obligations.push({ id: 'scope', property: 'quantity_or_scope', requiredTerms: terms.filter(t => /etablissement|lieu|compte|article/.test(t)) });
  }
  return { obligations, requiresExplicitQuantity: frame.quantity !== undefined || /\b(combien|maximum|minimum|limite|nombre)\b/.test(frame.normalized) };
}
