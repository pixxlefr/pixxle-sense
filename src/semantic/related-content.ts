/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {SourceArticle} from './types';
import {normalizeText} from './languages';
/** Navigation headings from older indexes: never infer a conflict from a teaser.
 * Exact region labels only; similar wording inside a substantive paragraph is kept. */
export function isRelatedSummary(article:SourceArticle):boolean {
 const headings=article.headingPath??(article.text.match(/^# (.+)/m)?.[1].split(' — ')??[]);
 return headings.slice(1).some(h=>/^(?:a lire aussi|articles? (?:associes|connexes|similaires)|related (?:articles?|posts?)|recommended articles?|articulos relacionados|leer tambien)$/.test(normalizeText(h).trim()));
}
