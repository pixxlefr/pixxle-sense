/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { SourceLink, SourceMedia } from '../semantic/types';
import { resolveSourceUrl, videoPlayerUrl } from '../semantic/media';

export const videoPlayerCss='.sense-media iframe{display:block;width:100%;aspect-ratio:16/9;height:auto;border:0;border-radius:10px;background:#0c1019}';

/** DOM creation only. Source HTML and captions are never assigned to innerHTML. */
export function appendResponseMedia(container: HTMLElement, media: readonly SourceMedia[]): void {
  for (const item of media.slice(0,4)) {
    const url=resolveSourceUrl(item.url);if(!url)continue;
    const doc=container.ownerDocument,figure=doc.createElement('figure');figure.className='sense-media';
    if(item.kind==='image'){
      const image=doc.createElement('img');image.src=url;image.alt=item.alt??item.title;image.loading='lazy';image.referrerPolicy='no-referrer';const target=item.targetUrl&&resolveSourceUrl(item.targetUrl);
      if(target){const anchor=doc.createElement('a');anchor.href=target;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.append(image);figure.append(anchor);}else figure.append(image);
    }else if(item.kind==='video'){
      const playerUrl=videoPlayerUrl(url);
      if(playerUrl){
        const frame=doc.createElement('iframe');frame.src=playerUrl;frame.title=item.title||'Lecteur vidéo';frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;figure.append(frame);
      }else if(item.playback!=='external'){
        const video=doc.createElement('video');video.src=url;video.controls=true;video.preload='none';video.setAttribute('playsinline','');video.setAttribute('aria-label',item.title);figure.append(video);
      }
    }else if(item.kind!=='video') continue;
    const caption=doc.createElement('figcaption');caption.textContent=item.title;figure.append(caption);
    const link=doc.createElement('a');link.href=(item.kind==='image'&&item.targetUrl&&resolveSourceUrl(item.targetUrl))||url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.kind==='image'?(item.targetUrl?'Ouvrir '+item.title:'Ouvrir l’image'):item.playback==='external'?'▶ Voir la vidéo sur le site d’origine':'Ouvrir la vidéo';
    if(item.playback==='external'&&!videoPlayerUrl(url))link.className='sense-video-link';figure.append(link);
    container.append(figure);
  }
}

/** Only links attached to the selected evidence are offered as actions. */
export function appendResponseLinks(container:HTMLElement,links:readonly SourceLink[]=[]):void {
  const doc=container.ownerDocument,list=doc.createElement('ul');list.className='sense-response-links';
  for(const item of links.slice(0,12)){
    const url=resolveSourceUrl(item.url);if(!url)continue;
    const li=doc.createElement('li'),a=doc.createElement('a');a.href=url;a.textContent=item.title;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li);
  }
  if(list.childElementCount){const title=doc.createElement('p');title.textContent='Liens utiles';container.append(title,list);}
}
