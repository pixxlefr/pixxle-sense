/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
export type AnswerStatus = 'answered' | 'partial' | 'clarification' | 'not_found' | 'out_of_scope' | 'contradictory';
export type EvidenceState = 'supported' | 'missing' | 'conflicting' | 'uncertain';
export type Evidence = { documentId: string; sectionId: string; start: number; end: number; quote: string; status: 'supported' | 'uncertain' | 'conflicting' };
export type Obligation = { id: string; property: string; state: EvidenceState; evidence: Evidence[] };
export type QuestionFrame = { original: string; normalized: string; kind: 'how' | 'why' | 'when' | 'where' | 'quantity' | 'possibility' | 'price' | 'general'; negated: boolean; quantity?: number; terms: string[] };
export type Passage = { documentId: string; sectionId: string; text: string; start: number; end: number };
