import {createBridgeSession} from './protocol';
const dispatch=createBridgeSession();
self.addEventListener('message',event=>self.postMessage(dispatch(event.data)));
