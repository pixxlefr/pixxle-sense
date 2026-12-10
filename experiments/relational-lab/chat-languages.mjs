/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {conversationLanguageAdapters} from '../../src/semantic/languages.ts';
// General Spanish surface forms, shared by every corpus; no domain answers.
export const chatLanguageAdapters=conversationLanguageAdapters.map(adapter=>adapter.id!=='es'?adapter:{...adapter,concepts:{...adapter.concepts,
 open:[...adapter.concepts.open,'abra','abre','abran','abrid'],
 must:[...adapter.concepts.must,'deben','necesitas'],
 then:[...adapter.concepts.then,'despues','continuacion'],
 add:[...adapter.concepts.add,'cree','crea','anada','agregue','registre'],
 delete:[...adapter.concepts.delete,'elimine','borre'],
 edit:[...adapter.concepts.edit,'modifique','cambie','edite']
}});
