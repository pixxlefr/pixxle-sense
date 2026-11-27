/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import { collectSiteContext } from './site-context';
import type { SiteContextOptions } from './site-context';
import {createWorkerConversation} from './worker-client';
import { appendResponseLinks, appendResponseMedia, videoPlayerCss } from './rich-response';
import { resolveSourceUrl } from '../semantic/media';
import { realizeProcedure } from '../../experiments/semantic-bridge/expression';
import { appendAnswerLayout, answerTitle, answerLayoutCss } from './answer-layout';
import { fetchSiteIndex } from './published-index';

export type SiteAssistantOptions = SiteContextOptions & {container?:HTMLElement;title?:string;subject?:string;indexUrl?:string};
/** A single local chat. No product-specific corpus or remotely hosted dependency. */
export async function mountSiteAssistant(options:SiteAssistantOptions={}) {
  const doc=options.document??document;
  const host=doc.createElement('div');host.dataset.senseIgnore='';
  (options.container??doc.body).append(host);
  const shadow=host.attachShadow({mode:'open'});
  const style=doc.createElement('style');style.textContent=answerLayoutCss+videoPlayerCss+`
    :host{display:block;color-scheme:dark;font:14px system-ui,sans-serif;color:#ebeff7}*{box-sizing:border-box}
    .shell{background:#0c1019;border:1px solid #313e55;border-radius:16px;overflow:hidden;max-width:720px;margin:20px auto}
    header{padding:18px;background:#151c29}h2{font-size:18px;margin:0 0 6px}small{color:#a1afc5;line-height:1.5}
    .thread{height:400px;overflow:auto;padding:16px}.message{white-space:pre-wrap;line-height:1.6;background:#151c29;border:1px solid #313e55;padding:13px;margin:12px 0;border-radius:12px}.user{background:#284b4b;margin-left:15%}
    form{display:flex;gap:8px;padding:14px}input{min-width:0;flex:1;padding:12px;background:#151c29;color:inherit;border:1px solid #313e55;border-radius:8px}button{background:#53ddae;color:#07221c;border:0;border-radius:8px;padding:10px;cursor:pointer;font-weight:700}
    a{color:#9cebd2;font-size:12px;display:block;margin-top:8px}.sense-media{margin:14px 0;white-space:normal}.sense-media img,.sense-media video{width:100%;max-height:290px;object-fit:contain;border-radius:8px;background:#0c1019}figcaption{font-size:12px;color:#a1afc5}
    .actions{padding:0 14px 14px;display:flex;gap:8px;flex-wrap:wrap}.actions button{background:#1e283a;color:inherit;font-size:12px}.notice{padding:0 14px 14px}
  `;
  shadow.append(style);
  const node=(tag:string,parent:Node,text?:string)=>{const e=doc.createElement(tag);if(text)e.textContent=text;parent.appendChild(e);return e;};
  const shell=node('section',shadow);shell.className='shell';shell.setAttribute('aria-label','Assistant SENSE');
  const header=node('header',shell);node('h2',header,options.title??'SENSE · Aide sur cette page');
  const stats=node('small',header,'Lecture locale du contenu…');stats.setAttribute('role','status');
  const thread=node('div',shell);thread.className='thread';thread.setAttribute('role','log');thread.setAttribute('aria-live','polite');
  const form=node('form',shell),input=node('input',form) as HTMLInputElement;input.placeholder='Posez votre question…';input.setAttribute('aria-label','Votre question');input.required=true;input.maxLength=4096;
  const send=node('button',form,'Envoyer') as HTMLButtonElement;send.type='submit';send.disabled=true;
  const actions=node('div',shell);actions.className='actions';
  const reset=node('button',actions,'Nouvelle conversation') as HTMLButtonElement;
  const refresh=node('button',actions,'Actualiser le contexte') as HTMLButtonElement;
  const notice=node('small',shell,'Calcul local · aucun LLM. Les images et vidéos proviennent des pages sources.');notice.className='notice';
  let context:Awaited<ReturnType<typeof collectSiteContext>>,bot:ReturnType<typeof createWorkerConversation>|undefined,destroyed=false,revision=0;
  const post=(text:string,user=false)=>{const el=node('div',thread,text);el.className='message'+(user?' user':'');return el;};
  async function reload(){
    const current=++revision;bot?.destroy();bot=undefined;
    send.disabled=true;refresh.disabled=true;reset.disabled=true;stats.textContent='Lecture locale du contenu…';
    try{
      const next=options.indexUrl ? await fetchSiteIndex(options.indexUrl,doc.URL) : await collectSiteContext({...options,document:doc});if(destroyed||current!==revision)return;
      const workerBot=createWorkerConversation(new Worker(new URL('./engine.worker.ts',import.meta.url),{type:'module'}),next.pack.articles,options.subject??doc.title);
      bot=workerBot;await workerBot.ready;if(destroyed||current!==revision)return;context=next;
      thread.replaceChildren();
      const loaded=context.pages.filter(p=>p.status==='loaded'||p.status==='indexed').length;
      const unavailable=context.pages.filter(p=>p.status==='error'||p.status==='unavailable').length;
      stats.textContent=`${context.pack.articles.length} sections · ${loaded} pages lues${unavailable?` · ${unavailable} indisponibles`:''} · CPU local dans un Worker`;
      post(context.pack.articles.length?'Posez une question sur le contenu de ce site.':'Aucun contenu documentaire lisible trouvé sur cette page.');
      send.disabled=!context.pack.articles.length;
    }catch{if(current===revision&&!destroyed){bot?.destroy();bot=undefined;stats.textContent='Le moteur local n’a pas pu démarrer. Vérifiez le contexte, les fichiers Worker et la configuration du site.';}}
    finally{if(current===revision&&!destroyed){refresh.disabled=false;reset.disabled=false;}}
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();const question=input.value.trim();if(!question||send.disabled||!bot)return;
    const current=revision;input.value='';post(question,true);send.disabled=true;
    try{const {value:result}=await bot.ask(question);if(destroyed||current!==revision)return;let answer=result.answer;
    const fact=context.pack.facts.find(f=>f.evidence.quote===answer&&result.evidence.some(e=>e.fact.evidence.source===f.evidence.source&&e.fact.evidence.start===f.evidence.start));
    if(result.status==='answered'&&result.diagnostics.language==='fr'&&fact){try{answer=realizeProcedure({fact,context:'first_contact'}).answer;}catch{/* Preserve unsupported source wording. */}}
    const message=post('');appendAnswerLayout(message,answer,answerTitle(result));
    for(const source of [...new Set(result.evidence.map(e=>e.fact.evidence.source))]){
      const article=context.pack.articles.find(a=>a.id===source),url=resolveSourceUrl(article?.url??'');
      if(url){const link=node('a',message,`Source : ${article!.text.match(/^# (.+)/m)?.[1]??'documentation'}`) as HTMLAnchorElement;link.href=url;link.target='_blank';link.rel='noopener noreferrer';}
    }
    appendResponseLinks(message,result.links);appendResponseMedia(message,result.media);thread.scrollTop=thread.scrollHeight;
    }catch{if(!destroyed&&current===revision)post('Le moteur local est indisponible. Actualisez le contexte pour réessayer.');}
    finally{if(!destroyed&&current===revision)send.disabled=false;}
  });
  reset.addEventListener('click',async()=>{if(bot){const current=++revision;send.disabled=true;reset.disabled=true;thread.replaceChildren();try{await bot.reset();if(current===revision&&!destroyed){post('Nouvelle conversation.');input.focus();}}catch{if(current===revision&&!destroyed)post('Le moteur local est indisponible. Actualisez le contexte.');}finally{if(current===revision&&!destroyed){send.disabled=false;reset.disabled=false;}}}});
  refresh.addEventListener('click',()=>void reload());
  await reload();
  return {host,refresh:reload,ask:async(question:string)=>{if(!bot||destroyed)throw new Error('SENSE context is not ready');return (await bot.ask(question)).value;},getContext:()=>context,destroy:()=>{destroyed=true;++revision;bot?.destroy();bot=undefined;host.remove();}};
}
