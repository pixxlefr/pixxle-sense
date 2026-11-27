/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {createBridgeSession} from './protocol';
const dispatch=createBridgeSession();
self.addEventListener('message',event=>self.postMessage(dispatch(event.data)));
