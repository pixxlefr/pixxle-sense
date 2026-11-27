/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {Match} from './types';
export class ReasoningEngine{decide(matches:Match[]):'answered'|'partial'|'unknown'{if(matches.length&&matches.every(m=>m.state==='supported'||m.state==='contradicted'))return 'answered';if(matches.some(m=>m.state==='supported'||m.state==='contradicted'||(m.state==='insufficient'&&m.evidence.length>0)))return 'partial';return 'unknown';}}
