/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Portable, model-free representation shared by Reader, Conversation and SDKs. */
export type KnowledgeValue = string | number | boolean;
export type Qualifier = { kind: 'condition' | 'scope' | 'time' | 'polarity'; value: string };
export type EvidenceSpan = {
  source: string;
  start: number;
  end: number;
  quote: string;
};
/** Each medium illustrates an exact documented passage. */
export type SourceMedia = {
  kind: 'image' | 'video'; url: string; title: string; alt?: string;
  /** Explicit resource/caption language, falling back to the containing page. */
  language?: string;
  playback?: 'native' | 'external';
  targetUrl?: string;
  evidence: EvidenceSpan;
};
export type SourceLink = {url:string; title:string; evidence:EvidenceSpan};
export type KnowledgeFact = {
  subject: string;
  relation: string;
  object: KnowledgeValue;
  unit?: string;
  qualifiers: Qualifier[];
  modality: 'asserted' | 'possible' | 'required' | 'prohibited';
  evidence: EvidenceSpan;
  extractor: 'symbolic-fr-0.1';
  confidence: 'explicit' | 'inferred';
};
export type SourceArticle = { id: string; text: string; language?: string; url?: string; headingPath?: string[]; media?: SourceMedia[]; links?: SourceLink[] };
export type KnowledgePack = {
  format: 'sense-knowledge-pack/1';
  language: string;
  articles: SourceArticle[];
  facts: KnowledgeFact[];
  coverage: { articles: number; sentences: number; extractedFacts: number };
};
