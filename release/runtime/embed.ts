/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {appendPublisherSignature} from './publisher.mjs';
import {startWordReveal} from './word-reveal.mjs';
import {normalizeBranding,brandingCss,designCss} from './branding.mjs';
import {normalizeChatStyle,chatStyleCss} from './chat-style.mjs';
import {conversationLayoutCss} from './conversation-layout.mjs';
import {clarificationChoices,appendClarification,appendClarificationGuides,disableClarifications,clarificationCss} from '../../chat-clarification.mjs';
import { collectSiteContext } from '../../src/web/site-context';
import type { SiteContextOptions } from '../../src/web/site-context';
import {createWorkerConversation} from './client.mjs';
import { appendResponseLinks, appendResponseMedia, videoPlayerCss } from './rich-response';
import { resolveSourceUrl } from '../../src/semantic/media';
import { realizeProcedure } from '../../experiments/semantic-bridge/expression';
import { appendAnswerLayout, answerTitle, answerLayoutCss } from '../../src/web/answer-layout';
import {fetchLocalizedIndex,normalizeLocale} from './localized-index.mjs';
import {interfaceMessages} from './messages.mjs';

export type SiteAssistantOptions = SiteContextOptions & {
  language?:string;container?:HTMLElement;title?:string;subject?:string;indexUrl?:string;
  subtitle?:string;logoUrl?:string;logoAlt?:string;welcomeMessage?:string;placeholder?:string;
  brandingText?:string;brandingUrl?:string;showBranding?:boolean;accentColor?:string;theme?:'dark'|'light';
  chatStyle?:'auto'|'bubbles'|'plain';bubbleRadius?:number|string;messageGap?:number|string;conversationWidth?:number|string;
  userBubbleColor?:string;userTextColor?:string;answerBubbleColor?:string;answerTextColor?:string;
  design?:'modern'|'glass';backgroundColor?:string;textColor?:string;fontFamily?:string;
  presentation?:'chat'|'search';display?:'inline'|'dialog';
  trigger?:'search'|'button';buttonLabel?:string;responseMode?:'instant'|'word';
};
/** A single local chat. No product-specific corpus or remotely hosted dependency. */
export async function mountSiteAssistant(options:SiteAssistantOptions={}) {
  const doc=options.document??document;
  let selectedLanguage=options.language??'auto';
  const automaticLanguage=doc.documentElement.lang||doc.defaultView?.navigator.language||'fr';
  let ui=interfaceMessages(normalizeLocale(selectedLanguage==='auto'?automaticLanguage:selectedLanguage));
  const branding=normalizeBranding({title:ui.title,welcomeMessage:ui.welcome,placeholder:ui.placeholder,brandingText:ui.brand,...options},doc.URL);
  const host=doc.createElement('div');host.dataset.senseIgnore='';
  (options.container??doc.body).append(host);
  const chatStyle=normalizeChatStyle(options);host.dataset.senseChatStyle=chatStyle.style;
  if(chatStyle.variables['--sense-user-bubble'])host.dataset.senseUserColor='true';
  if(chatStyle.variables['--sense-answer-bubble'])host.dataset.senseAnswerColor='true';
  for(const [key,value] of Object.entries(chatStyle.variables))if(value)host.style.setProperty(key,value);
  host.dataset.senseTheme=branding.theme;host.dataset.senseDesign=branding.design;
  if(branding.backgroundColor)host.style.setProperty('--sense-bg',branding.backgroundColor);
  if(branding.textColor){host.style.setProperty('--sense-text',branding.textColor);host.style.setProperty('--sense-muted',branding.textColor);}
  host.style.setProperty('--sense-font-family',branding.fontFamily);
  host.style.setProperty('--sense-accent',branding.accentColor);
  host.style.setProperty('--sense-accent-text',branding.accentText);
  const shadow=host.attachShadow({mode:'open'});
  const style=doc.createElement('style');style.textContent=answerLayoutCss+videoPlayerCss+clarificationCss+`
    :host{all:initial;display:block;color-scheme:dark;font:14px/1.5 var(--sense-font-family,system-ui,sans-serif);color:#ebeff7;direction:ltr;writing-mode:horizontal-tb}
    /* The light-DOM host can still receive site CSS. Reset inherited values on
       the internal roots too; these elements cannot be selected by site CSS. */
    .shell,.sense-search,.sense-launch-button,.sense-search-status,.sense-resume{font:14px/1.5 var(--sense-font-family,system-ui,sans-serif);color:var(--sense-text,#ebeff7);text-align:start;text-indent:0;text-transform:none;letter-spacing:normal;word-spacing:normal;white-space:normal;direction:ltr;writing-mode:horizontal-tb;text-shadow:none;-webkit-text-fill-color:currentColor}
    *{box-sizing:border-box}
    .shell{background:#0c1019;border:1px solid #313e55;border-radius:16px;overflow:hidden;max-width:720px;margin:20px auto}
    header{padding:18px;background:#151c29}h2{font-size:18px;margin:0 0 6px}small{color:#a1afc5;line-height:1.5}
    .thread{height:400px;overflow:auto;padding:16px}.message{white-space:pre-wrap;line-height:1.6;background:#151c29;border:1px solid #313e55;padding:13px;margin:12px 0;border-radius:12px}.user{background:#284b4b;margin-left:15%}
    form{display:flex;gap:8px;padding:14px}input{min-width:0;flex:1;padding:12px;background:#151c29;color:inherit;border:1px solid #313e55;border-radius:8px}button{background:#53ddae;color:#07221c;border:0;border-radius:8px;padding:10px;cursor:pointer;font-weight:700}
    a{color:#9cebd2;font-size:12px;display:block;margin-top:8px}.sense-media{margin:14px 0;white-space:normal}.sense-media img,.sense-media video{width:100%;max-height:290px;object-fit:contain;border-radius:8px;background:#0c1019}figcaption{font-size:12px;color:#a1afc5}
    .actions{padding:0 14px 14px;display:flex;gap:8px;flex-wrap:wrap}.actions button{background:#1e283a;color:inherit;font-size:12px}.notice{padding:0 14px 14px}
  `;
  style.textContent+=brandingCss;
  shadow.append(style);
  const node=(tag:string,parent:Node,text?:string)=>{const e=doc.createElement(tag);if(text)e.textContent=text;parent.appendChild(e);return e;};
  const searchMode=options.presentation==='search'||options.trigger==='search'||options.trigger==='button';
  const buttonMode=options.trigger==='button';
  const dialogMode=searchMode&&(options.trigger!==undefined||options.display==='dialog');
  host.dataset.sensePresentation=searchMode?'search':'chat';
  const launcher=node('form',shadow);launcher.className='sense-search';launcher.hidden=!searchMode||buttonMode;
  const searchInput=node('input',launcher) as HTMLInputElement;searchInput.placeholder=branding.placeholder;searchInput.setAttribute('aria-label','Rechercher dans le contenu du site');searchInput.required=true;searchInput.maxLength=4096;
  const searchStatus=node('small',shadow,'Chargement de la documentation…');searchStatus.hidden=!searchMode;searchStatus.className='sense-search-status';searchStatus.setAttribute('role','status');
  const resume=node('button',shadow,'Reprendre la conversation') as HTMLButtonElement;resume.type='button';resume.hidden=true;resume.className='sense-resume';
  const searchSend=node('button',launcher,'Demander à Pixxle Sense') as HTMLButtonElement;searchSend.type='submit';searchSend.disabled=true;
  const launchButton=node('button',shadow,options.buttonLabel?.trim()||'Demander à Pixxle Sense') as HTMLButtonElement;launchButton.type='button';launchButton.className='sense-launch-button';launchButton.hidden=!buttonMode;launchButton.disabled=true;launchButton.setAttribute('aria-haspopup','dialog');
  let returnFocus:HTMLElement|undefined;
  let animation:ReturnType<typeof startWordReveal>|undefined;
  const dialog=dialogMode?node('dialog',shadow) as HTMLDialogElement:undefined;
  if(dialog){dialog.className='sense-dialog';dialog.setAttribute('aria-label',branding.title);}
  const shell=node('section',dialog??shadow);shell.className='shell';shell.setAttribute('aria-label',branding.title);shell.hidden=searchMode;
  shell.classList.toggle('sense-conversation',searchMode);
  const header=node('header',shell),heading=node('div',header);heading.className='sense-heading';
  if(branding.logoUrl){
    const logo=doc.createElement('img');logo.className='sense-logo';logo.alt=branding.logoAlt;logo.width=44;logo.height=44;logo.referrerPolicy='no-referrer';
    logo.addEventListener('error',()=>logo.remove(),{once:true});logo.src=branding.logoUrl;heading.append(logo);
  }
  const identity=node('div',heading);node('h2',identity,branding.title);
  if(branding.subtitle){const subtitle=node('p',identity,branding.subtitle);subtitle.className='sense-subtitle';}
  const close=node('button',header,'Fermer') as HTMLButtonElement;close.type='button';close.className='sense-close';close.hidden=!searchMode;if(branding.design==='glass'){close.textContent='×';close.setAttribute('aria-label','Fermer');close.title='Fermer';}
  const stats=node('small',header,'Lecture locale du contenu…');stats.setAttribute('role','status');
  const thread=node('div',shell);thread.className='thread';thread.setAttribute('role','log');thread.setAttribute('aria-live','polite');
  const form=node('form',shell),input=node('input',form) as HTMLInputElement;input.placeholder=branding.placeholder;input.setAttribute('aria-label','Votre question');input.required=true;input.maxLength=4096;
  const send=node('button',form,'Envoyer') as HTMLButtonElement;send.type='submit';send.disabled=true;send.className='sense-send';if(branding.design==='glass'){send.textContent='';const arrow=doc.createElementNS('http://www.w3.org/2000/svg','svg');arrow.setAttribute('viewBox','0 0 24 24');arrow.setAttribute('aria-hidden','true');arrow.setAttribute('focusable','false');const path=doc.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M12 19V5M5 12l7-7 7 7');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');arrow.append(path);send.append(arrow);send.setAttribute('aria-label','Envoyer');send.title='Envoyer';}
  const actions=node('div',shell);actions.className='actions';
  const languageLabel=node('label',actions);languageLabel.className='sense-language';languageLabel.hidden=true;
  const languageText=node('span',languageLabel);
  const languageSelect=node('select',languageLabel) as HTMLSelectElement;
  languageSelect.addEventListener('change',()=>{selectedLanguage=languageSelect.value;void reload();});
  const reset=node('button',actions,'Nouvelle conversation') as HTMLButtonElement;
  const refresh=node('button',actions,searchMode?'Actualiser les sources':'Actualiser le contexte') as HTMLButtonElement;
  const modeLabel=node('label',actions,'Réponse : ');modeLabel.className='sense-response-mode';
  const mode=node('select',modeLabel) as HTMLSelectElement;mode.setAttribute('aria-label','Affichage de la réponse');
  const instantOption=node('option',mode,'Immédiate') as HTMLOptionElement;instantOption.value='instant';
  const wordOption=node('option',mode,'Mot à mot') as HTMLOptionElement;wordOption.value='word';mode.value=options.responseMode==='word'?'word':'instant';
  const revealAll=node('button',actions,'Afficher tout') as HTMLButtonElement;revealAll.type='button';revealAll.hidden=true;
  mode.addEventListener('change',()=>{if(mode.value==='instant')animation?.finish();});revealAll.addEventListener('click',()=>animation?.finish());
  const notice=node('small',shell,searchMode?'Réponses et médias issus du contenu de ce site.':'Calcul local · aucun LLM. Les images et vidéos proviennent des pages sources.');notice.className='notice';
  if(branding.showBranding&&branding.brandingText){
    const footer=node('footer',shell);footer.className='sense-branding';
    const label=node('span',footer);label.className='sense-branding-label';
    if(branding.brandingUrl){const link=node('a',label,branding.brandingText) as HTMLAnchorElement;link.href=branding.brandingUrl;link.target='_blank';link.rel='noopener noreferrer';}
    else label.textContent=branding.brandingText;
    appendPublisherSignature(footer);
  }
  function applyLanguage(language:string,languages:string[]=[language]){
    ui=interfaceMessages(language);host.lang=language;
    searchInput.setAttribute('aria-label',ui.search);searchInput.placeholder=options.placeholder??ui.placeholder;
    searchSend.textContent=ui.ask;launchButton.textContent=options.buttonLabel??ui.ask;resume.textContent=ui.resume;
    close.setAttribute('aria-label',ui.close);close.title=ui.close;if(branding.design!=='glass')close.textContent=ui.close;
    input.setAttribute('aria-label',ui.question);input.placeholder=options.placeholder??ui.placeholder;
    send.setAttribute('aria-label',ui.send);send.title=ui.send;if(branding.design!=='glass')send.textContent=ui.send;
    reset.textContent=ui.reset;refresh.textContent=ui.refresh;modeLabel.firstChild!.textContent=ui.response;mode.setAttribute('aria-label',ui.mode);
    instantOption.textContent=ui.instant;wordOption.textContent=ui.word;revealAll.textContent=ui.all;
    notice.textContent=searchMode?ui.notice:ui.local;
    if(options.title===undefined){identity.querySelector('h2')!.textContent=ui.title;dialog?.setAttribute('aria-label',ui.title);shell.setAttribute('aria-label',ui.title);}
    if(options.brandingText===undefined){const label=shell.querySelector('.sense-branding-label');if(label){const link=label.querySelector('a');(link??label).textContent=ui.brand;}}
    languageText.textContent=ui.language;languageSelect.setAttribute('aria-label',ui.language);languageSelect.replaceChildren();
    for(const l of languages){const option=node('option',languageSelect,l==='fr'?'Français':l==='en'?'English':l==='es'?'Español':l) as HTMLOptionElement;option.value=l;}
    languageSelect.value=language;languageLabel.hidden=languages.length<2;
  }
  applyLanguage(normalizeLocale(selectedLanguage==='auto'?automaticLanguage:selectedLanguage)||'fr');
  style.textContent+=`
    [hidden]{display:none!important}.sense-search{max-width:800px;margin:24px auto;padding:8px;border:1px solid var(--sense-border);border-radius:28px;background:var(--sense-panel);display:flex;gap:8px}
    .sense-search input{border:0;background:transparent;border-radius:20px}.sense-search button{border-radius:20px;padding:12px 20px}
    .sense-conversation{max-width:1000px}.sense-conversation header{position:relative;background:var(--sense-bg);padding-right:90px;border-bottom:1px solid var(--sense-border)}
    .sense-close{position:absolute;right:16px;top:18px;background:var(--sense-action);color:var(--sense-text)}
    .sense-conversation .thread{position:relative;height:clamp(300px,55dvh,720px);padding:24px clamp(16px,4vw,56px);scroll-behavior:smooth}
    .sense-conversation .message{border:0;background:transparent;padding:16px 0;margin:8px 0;white-space:normal;overflow-wrap:anywhere}
    .sense-conversation .user{background:var(--sense-user);border-radius:18px;padding:12px 18px;margin-left:auto;max-width:85%;width:fit-content;white-space:pre-wrap}
    .sense-conversation>form{border-top:1px solid var(--sense-border);background:var(--sense-bg)}
    .sense-dialog{background:var(--sense-bg);color:var(--sense-text);border:1px solid var(--sense-border);border-radius:20px;padding:0;position:fixed;inset:20px;margin:0;width:calc(100vw - 40px);height:calc(100dvh - 40px);max-width:none;max-height:none;overflow:hidden}
    .sense-dialog::backdrop{background:#0009;backdrop-filter:blur(4px)}.sense-dialog .shell{margin:0;border:0;max-width:none}.sense-dialog .shell{height:100%;display:flex;flex-direction:column}.sense-dialog .thread{height:auto;flex:1;min-height:0}.sense-dialog header,.sense-dialog form,.sense-dialog .actions{flex-shrink:0}
    .sense-search-status{display:block;text-align:center;margin:8px auto;padding:6px 12px;width:fit-content;max-width:100%;border-radius:12px;background:var(--sense-panel);color:var(--sense-muted)}.sense-resume{display:block;margin:12px auto;background:var(--sense-action);color:var(--sense-text)}
    .sense-conversation .sense-media{max-width:640px}.sense-conversation .sense-media img{max-height:200px}
    .sense-launch-button{display:block;margin:24px auto;padding:14px 22px;border-radius:24px}.sense-language{display:flex;align-items:center;gap:6px;font-size:12px}.sense-response-mode{display:flex;align-items:center;gap:6px;font-size:12px;margin-left:auto;color:var(--sense-muted)}select{font:inherit;background:var(--sense-panel);color:var(--sense-text);border:1px solid var(--sense-border);border-radius:8px;padding:8px;max-width:100%}
    .sense-dialog .notice,.sense-dialog .sense-branding{flex-shrink:0}.sense-dialog .thread>.message{max-width:900px;margin-left:auto;margin-right:auto}.sense-dialog .thread>.user{max-width:min(85%,900px);margin-right:max(0px,calc((100% - 900px)/2))}
    @media(max-height:520px){.sense-dialog header{padding:10px 90px 10px 12px}.sense-dialog .notice,.sense-dialog .sense-branding{display:none}.sense-dialog .actions{padding-bottom:8px}}
    button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--sense-accent);outline-offset:3px}
    @media(max-width:600px){.sense-search{flex-wrap:wrap;border-radius:16px}.sense-search input{flex-basis:100%}.sense-search button{width:100%}.sense-dialog{inset:20px;width:calc(100vw - 40px);height:calc(100dvh - 40px);border-radius:20px}.sense-dialog .shell{height:100%;display:flex;flex-direction:column}.sense-dialog .thread{height:auto;flex:1;min-height:0}.sense-conversation .thread{padding:16px}.sense-conversation .actions{gap:6px}}
    @media(prefers-reduced-motion:reduce){.sense-conversation .thread{scroll-behavior:auto}}
  `;
  style.textContent+=designCss+conversationLayoutCss+chatStyleCss;
  const open=()=>{if(destroyed)return;if(shell.hidden){const focused=shadow.activeElement??doc.activeElement;returnFocus=focused instanceof HTMLElement?focused:searchInput;}shell.hidden=false;if(dialog&&!dialog.open)dialog.showModal();input.focus();};
  const hide=()=>{animation?.finish();if(dialog?.open)dialog.close();shell.hidden=searchMode;(returnFocus?.isConnected?returnFocus:searchInput).focus();};
  close.addEventListener('click',hide);launchButton.addEventListener('click',open);resume.addEventListener('click',open);
  dialog?.addEventListener('cancel',event=>{event.preventDefault();hide();});
  launcher.addEventListener('submit',event=>{event.preventDefault();const question=searchInput.value.trim();if(!question||send.disabled)return;open();searchInput.value='';void submitQuestion(question);});
  let context:Awaited<ReturnType<typeof collectSiteContext>>,bot:ReturnType<typeof createWorkerConversation>|undefined,destroyed=false,revision=0;
  const post=(text:string,user=false)=>{const el=node('div',thread,text);el.className='message'+(user?' user':'');return el;};
  async function reload(){
    const current=++revision;animation?.finish();disableClarifications(thread);thread.replaceChildren();bot?.destroy();bot=undefined;languageSelect.disabled=true;
    send.disabled=true;searchSend.disabled=true;launchButton.disabled=true;refresh.disabled=true;reset.disabled=true;stats.textContent=ui.reading;searchStatus.textContent=ui.loading;
    try{
      const next=options.indexUrl ? await fetchLocalizedIndex(options.indexUrl,doc.URL,selectedLanguage,automaticLanguage) : await collectSiteContext({...options,document:doc});if(destroyed||current!==revision)return;
      const workerBot=createWorkerConversation(new Worker(new URL('../../src/web/engine.worker.ts',import.meta.url),{type:'module'}),next.pack.articles,options.subject??doc.title,next.contentCorpus,()=>doc.URL);
      bot=workerBot;await workerBot.ready;if(destroyed||current!==revision)return;context=next;
      const selection=(next as any).languageSelection;applyLanguage(selection?.language??normalizeLocale(next.pack.language)??'fr',selection?.languages);
      thread.replaceChildren();
      const loaded=context.pages.filter(p=>p.status==='loaded'||p.status==='indexed').length;
      const unavailable=context.pages.filter(p=>p.status==='error'||p.status==='unavailable').length;
      stats.textContent=ui.pages(loaded)+(unavailable?` · ${ui.unavailableCount(unavailable)}`:'');
      post(context.pack.articles.length?(options.welcomeMessage??ui.welcome):ui.empty);
      searchStatus.textContent=context.pack.articles.length?ui.ready(loaded):ui.empty;
      send.disabled=!context.pack.articles.length;searchSend.disabled=send.disabled;launchButton.disabled=send.disabled;
    }catch(error){if(current===revision&&!destroyed){bot?.destroy();bot=undefined;context=undefined as any;stats.textContent=ui.failed;searchStatus.textContent=stats.textContent;
      const detail=error as {code?:string;status?:number;indexPath?:string};
      if(detail.code==='index_unavailable'){
        const label=host.lang==='en'?'Index unavailable':host.lang==='es'?'Índice no disponible':'Index indisponible';
        searchStatus.textContent=`${label}${detail.status?` (HTTP ${detail.status})`:''} : ${detail.indexPath}`;post(searchStatus.textContent);
      }
    }}
    finally{if(current===revision&&!destroyed){refresh.disabled=false;reset.disabled=false;languageSelect.disabled=false;}}
  }
  async function submitQuestion(question:string){
    question=question.trim();if(!question||send.disabled||!bot)return;
    disableClarifications(thread);resume.hidden=!searchMode;
    const current=revision;input.value='';post(question,true);send.disabled=true;searchSend.disabled=true;
    const pending=post(ui.searching);pending.setAttribute('role','status');thread.scrollTop=thread.scrollHeight;
    try{const {value:result}=await bot.ask(question);if(destroyed||current!==revision)return;let answer=result.answer;
    const fact=context.pack.facts.find(f=>f.evidence.quote===answer&&result.evidence.some(e=>e.fact.evidence.source===f.evidence.source&&e.fact.evidence.start===f.evidence.start));
    if(result.status==='answered'&&result.diagnostics.language==='fr'&&fact){try{answer=realizeProcedure({fact,context:'first_contact'}).answer;}catch{/* Preserve unsupported source wording. */}}
    const clarification=clarificationChoices(result,context.pack.articles,doc.URL);
    const message=post('');
    if(clarification){
      appendAnswerLayout(message,clarification.prompt);
      if(clarification.choices.length){
        appendClarification(message,clarification,(choice:string)=>void submitQuestion(choice));
        message.querySelector('legend')!.textContent=ui.choose;message.querySelector('button')!.textContent=ui.show;
      }
      appendClarificationGuides(message,clarification.guides,host.lang,!clarification.choices.length);
      thread.scrollTop=message.offsetTop-16;return;
    }
    const answerNodes=appendAnswerLayout(message,answer,answerTitle({...result,evidence:result.diagnostics.procedureVideo?result.evidence.filter(e=>!result.media.some(m=>JSON.stringify(m.evidence)===JSON.stringify(e.fact.evidence))):result.evidence}));
    for(const source of [...new Set(result.evidence.map(e=>e.fact.evidence.source))]){
      const article=context.pack.articles.find(a=>a.id===source),url=resolveSourceUrl(article?.url??'');
      if(url){const link=node('a',message,`${host.lang==='es'?'Fuente:':host.lang==='en'?'Source:':'Source :'} ${article!.text.match(/^# (.+)/m)?.[1]??'documentation'}`) as HTMLAnchorElement;link.href=url;link.target='_blank';link.rel='noopener noreferrer';}
    }
    if(result.evidence.some(e=>(context.pack.articles.find(a=>a.id===e.fact.evidence.source) as any)?.provenance?.kind==='provided-translation')){node('small',message,ui.translated).className='sense-translation-note';}
    else if(result.evidence.some(e=>(context.pack.articles.find(a=>a.id===e.fact.evidence.source) as any)?.provenance?.kind==='provided-content')){node('small',message,ui.provided).className='sense-translation-note';}
    appendResponseLinks(message,result.links,host.lang);appendResponseMedia(message,result.media,host.lang);pending.remove();thread.scrollTop=message.offsetTop-16;
    const reducedMotion=doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(mode.value==='word'&&!reducedMotion&&(!dialog||dialog.open)){
      message.setAttribute('aria-busy','true');revealAll.hidden=false;
      const currentAnimation=startWordReveal(answerNodes);animation=currentAnimation;await currentAnimation.finished;
      message.removeAttribute('aria-busy');if(animation===currentAnimation){animation=undefined;revealAll.hidden=true;}
    }
    }catch{if(!destroyed&&current===revision)post(ui.unavailable);}
    finally{pending.remove();if(!destroyed&&current===revision){send.disabled=false;searchSend.disabled=false;}}
  }
  form.addEventListener('submit',event=>{event.preventDefault();void submitQuestion(input.value);});
  reset.addEventListener('click',async()=>{if(bot){const current=++revision;animation?.finish();send.disabled=true;searchSend.disabled=true;reset.disabled=true;thread.replaceChildren();try{await bot.reset();if(current===revision&&!destroyed){post(ui.newChat);input.focus();}}catch{if(current===revision&&!destroyed)post(ui.unavailable);}finally{if(current===revision&&!destroyed){send.disabled=false;searchSend.disabled=false;reset.disabled=false;}}}});
  refresh.addEventListener('click',()=>void reload());
  await reload();
  return {host,open,close:hide,submit:async(question:string)=>{open();await submitQuestion(question);},refresh:reload,ask:async(question:string)=>{if(!bot||destroyed)throw new Error('Pixxle Sense context is not ready');return (await bot.ask(question)).value;},getContext:()=>context,destroy:()=>{destroyed=true;++revision;animation?.finish();bot?.destroy();bot=undefined;if(dialog?.open)dialog.close();host.remove();}};
}
