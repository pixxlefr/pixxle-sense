/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { Evidence, Passage } from './types';
import type { AnswerContract } from './answer-contract';

const fold = (s: string) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function validateEvidence(contract: AnswerContract, passages: Passage[]): { state: 'supported' | 'missing' | 'uncertain'; evidence: Evidence[]; missing: string[] } {
  const evidence: Evidence[] = [];
  const missing: string[] = [];
  for (const obligation of contract.obligations) {
    const candidates = passages.filter(p => {
      const text = fold(p.text);
      const strong = obligation.requiredTerms.filter(t => t.length > 3);
      if (!strong.length || !strong.some(t => text.includes(t))) return false;
      if (obligation.property === 'possibility' && !/\b(possible|peut|autorise|compatible|fonctionne|pris en charge)\b/.test(text)) return false;
      if (obligation.property === 'price' && !/\b(prix|tarif|gratuit|gratuite|euro|eur|coute|facture|payant)\b/.test(text)) return false;
      if (contract.requiresExplicitQuantity && !/\b\d+\b|\b(maximum|minimum|limite|illimite|jusqu a|par)\b/.test(text)) return false;
      return true;
    });
    if (!candidates.length) { missing.push(obligation.id); continue; }
    const p = candidates[0];
    evidence.push({ documentId: p.documentId, sectionId: p.sectionId, start: p.start, end: p.end, quote: p.text, status: 'supported' });
  }
  return { state: missing.length ? (evidence.length ? 'uncertain' : 'missing') : 'supported', evidence, missing };
}
