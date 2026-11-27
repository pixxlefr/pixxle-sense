import { createEngineSession } from './engine-session';
import type { EngineRequest } from './engine-session';
const session=createEngineSession();
self.addEventListener('message',(event:MessageEvent<EngineRequest>)=>self.postMessage(session(event.data)));
