/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { KnowledgeFact, Qualifier, SourceArticle } from './types';

const numberWords: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7,
  huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, vingt: 20, trente: 30,
};
const numberToken = String.raw`\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|vingt|trente`;
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
const clean = (text: string) => text.trim().replace(/^[«"'“”]+|[»"'“”.,;:!?]+$/g, '').trim();
const amount = (token: string) => numberWords[normalize(token)] ?? Number(token);

type Sentence = { text: string; start: number; end: number };
function sentences(text: string): Sentence[] {
  const result: Sentence[] = [];
  const re = /[^\n.!?]+(?:[.!?]+|$)/g;
  for (const match of text.matchAll(re)) {
    const raw = match[0];
    const leading = raw.search(/\S/);
    if (leading < 0) continue;
    const value = raw.trim();
    const start = (match.index ?? 0) + leading;
    result.push({ text: value, start, end: start + value.length });
  }
  return result;
}

function qualifiers(sentence: string): Qualifier[] {
  const found: Qualifier[] = [];
  const lower = normalize(sentence);
  const condition = sentence.match(/\b(?:gratuitement|sur l'offre gratuite|avec l'offre gratuite|pour les comptes gratuits|uniquement avec[^,.!?]*)\b/i);
  if (condition) found.push({ kind: 'condition', value: clean(condition[0]) });
  const scope = sentence.match(/\b(?:par espace|dans chaque espace|pour chaque[^,.!?]*)\b/i);
  if (scope) found.push({ kind: 'scope', value: clean(scope[0]) });
  if (/\bne\s+.+\s+pas\b/.test(lower)) found.push({ kind: 'polarity', value: 'negative' });
  const dated = sentence.match(/\b(?:depuis|à compter du|a compter du|jusqu'au|jusqu’au)\s+[^,.!?]+/i);
  if (dated) found.push({ kind: 'time', value: clean(dated[0]) });
  return found;
}

/**
 * Conservative first-pass French Reader. It extracts a small set of generic
 * semantic relations and preserves the exact sentence as evidence. Unknown
 * constructions are intentionally left unparsed instead of guessed.
 */
export class SemanticReader {
  read(articles: SourceArticle[]): KnowledgeFact[] {
    const facts: KnowledgeFact[] = [];
    for (const article of articles) {
      for (const sentence of sentences(article.text)) {
        facts.push(...this.readSentence(article.id, sentence));
      }
    }
    return facts;
  }

  private readSentence(source: string, sentence: Sentence): KnowledgeFact[] {
    const text = sentence.text;
    const base = {
      qualifiers: qualifiers(text),
      modality: 'asserted' as const,
      evidence: { source, start: sentence.start, end: sentence.end, quote: text },
      extractor: 'symbolic-fr-0.1' as const,
      confidence: 'explicit' as const,
    };
    const facts: KnowledgeFact[] = [];
    const add = (subject: string, relation: string, object: string | number, unit?: string, modality: KnowledgeFact['modality'] = 'asserted') => {
      facts.push({ ...base, subject: clean(subject).toLocaleLowerCase('fr'), relation, object, ...(unit ? { unit: clean(unit).toLocaleLowerCase('fr') } : {}), modality });
    };

    // “Vous pouvez créer jusqu’à trois espaces de travail” → workspace maximum.
    const max = text.match(new RegExp(String.raw`(?:jusqu['’ ]à|au maximum|maximum(?: de)?)\s*(${numberToken})\s+([\p{L}][\p{L}\s'-]{0,48}?)(?=\s+(?:gratuitement|avec|sur|sans|dans|pour|$|[,.;!?]))`, 'iu'));
    if (max) {
      const unit = clean(max[2]);
      const unitNorm = normalize(unit);
      const condition = normalize(text).includes('gratuit') ? [{ kind: 'condition', value: 'offre gratuite' } as Qualifier] : [];
      facts.push({ ...base, subject: unit.toLocaleLowerCase('fr'), relation: 'maximum_quantity', object: amount(max[1]), unit: unit.toLocaleLowerCase('fr'), qualifiers: [...base.qualifiers, ...condition], modality: 'possible' });
    }

    // “Chaque espace accueille quatre collaborateurs” → quantity per subject.
    const each = text.match(new RegExp(String.raw`\bchaque\s+([\p{L}][\p{L}\s'-]{0,36}?)\s+(?:peut\s+(?:accueillir|contenir|héberger)|accueille|contient|héberge)\s+(?:jusqu['’ ]à\s*)?(${numberToken})\s+([\p{L}][\p{L}\s'-]{0,36}?)(?=\s+(?:[,.;!?]|$))`, 'iu'));
    if (each) add(each[1], 'capacity_per_subject', amount(each[2]), each[3]);

    // “Pour X, vous devez Y” / “Pour X, il faut Y” → requirement.
    const requirement = text.match(/\bpour\s+([^,;.!?]+),?\s+(?:vous\s+devez|il\s+faut|vous\s+êtes\s+tenu(?:e)?s?\s+de)\s+([^.!?]+)/i);
    if (requirement) {
      add(requirement[1], 'requires', clean(requirement[2]), undefined, 'required');
    }

    // “X est réservé aux comptes payants” → restriction, retaining its wording.
    const restriction = text.match(/\b(.+?)\s+(?:est|sont)\s+(?:réservé(?:e)?s?|limité(?:e)?s?)\s+(?:à|aux|au)\s+([^.!?]+)/i);
    if (restriction) add(restriction[1], 'restricted_to', clean(restriction[2]), undefined, 'prohibited');

    // Avoid outputting duplicate facts when a sentence fits overlapping patterns.
    const seen = new Set<string>();
    return facts.filter(fact => {
      const key = `${fact.subject}|${fact.relation}|${fact.object}|${fact.unit ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}
