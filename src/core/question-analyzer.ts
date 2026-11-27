/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { QuestionFrame } from './types';

const STOP = new Set('alors au aux avec ce ces cette dans de des du elle en et est la le les leur lui mais me mon ne nos notre nous on ou par pas pour que qui sa se son sur un une vous votre'.split(' '));
const fold = (s: string) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

export function analyzeQuestion(input: string): QuestionFrame {
  const normalized = fold(input);
  const kind: QuestionFrame['kind'] = /\b(comment|etapes|procedure)\b/.test(normalized) ? 'how'
    : /\bpourquoi\b/.test(normalized) ? 'why'
    : /\b(quand|date|delai)\b/.test(normalized) ? 'when'
    : /\b(ou|adresse|lieu)\b/.test(normalized) ? 'where'
    : /\b(combien|cout|prix|tarif|gratuit)\b/.test(normalized) ? 'price'
    : /\b(peut|possible|autorise|compatible)\b/.test(normalized) ? 'possibility'
    : /\b(nombre|maximum|minimum|limite|combien)\b/.test(normalized) ? 'quantity' : 'general';
  const num = normalized.match(/\b\d+\b/);
  return { original: input, normalized, kind, negated: /\b(ne|pas|jamais|aucun|aucune|plus)\b/.test(normalized), quantity: num ? Number(num[0]) : undefined, terms: normalized.split(' ').filter(t => t.length > 2 && !STOP.has(t)) };
}
