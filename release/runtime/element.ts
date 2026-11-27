/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {mountSiteAssistant} from './embed';
import {elementOptions,senseAttributes} from './element-options.mjs';

/** Drop-in HTML/PHP integration. Every element owns its own local session. */
class SenseAssistantElement extends HTMLElement {
  static observedAttributes=senseAttributes;
  private revision=0;
  private queued=false;
  private assistant?:Awaited<ReturnType<typeof mountSiteAssistant>>;
  connectedCallback(){this.dataset.senseIgnore='';this.scheduleMount();}
  disconnectedCallback(){++this.revision;this.assistant?.destroy();this.assistant=undefined;}
  attributeChangedCallback(){if(this.isConnected)this.scheduleMount();}
  private scheduleMount(){
    if(this.queued)return;this.queued=true;
    queueMicrotask(()=>{this.queued=false;if(this.isConnected)void this.mount();});
  }
  private async mount(){
    const revision=++this.revision;
    this.assistant?.destroy();this.assistant=undefined;this.replaceChildren();this.dataset.senseState='loading';
    try{
      const assistant=await mountSiteAssistant({...elementOptions(this),container:this});
      if(!this.isConnected||revision!==this.revision){assistant.destroy();return;}
      this.assistant=assistant;this.dataset.senseState=assistant.getContext()?'ready':'error';
    }catch{
      if(!this.isConnected||revision!==this.revision)return;
      this.dataset.senseState='error';const error=document.createElement('p');error.setAttribute('role','status');error.textContent='Pixxle Sense ne peut pas démarrer. Vérifiez les sources et les fichiers installés.';this.replaceChildren(error);
    }
  }
  open(){this.assistant?.open();}
  close(){this.assistant?.close();}
  async submit(question:string){if(!this.assistant)throw new Error('Pixxle Sense is not ready');await this.assistant.submit(question);}
}
if(!customElements.get('sense-assistant'))customElements.define('sense-assistant',SenseAssistantElement);
