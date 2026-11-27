/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {appendResponseLinks as appendLinks,appendResponseMedia as appendMedia} from '../../src/web/rich-response';
import type {SourceLink,SourceMedia} from '../../src/semantic/types';
export {videoPlayerCss} from '../../src/web/rich-response';

// Localize controls only; captions and linked source titles retain their exact text.
export function appendResponseLinks(container:HTMLElement,links:readonly SourceLink[]=[],language='fr'){
  appendLinks(container,links);
  if(language==='fr')return;
  const list=container.lastElementChild;
  if(list?.classList.contains('sense-response-links')&&list.previousElementSibling)
    list.previousElementSibling.textContent=language==='es'?'Enlaces útiles':'Useful links';
}
export function appendResponseMedia(container:HTMLElement,media:readonly SourceMedia[],language='fr'){
  const count=container.children.length;
  appendMedia(container,media);
  if(language==='fr')return;
  const es=language==='es';
  for(const figure of Array.from(container.children).slice(count)){
    const link=figure.lastElementChild;
    if(link?.tagName!=='A')continue;
    const label=link.textContent??'';
    if(label==='Ouvrir l’image')link.textContent=es?'Abrir la imagen':'Open image';
    else if(label==='Ouvrir la vidéo')link.textContent=es?'Abrir el vídeo':'Open video';
    else if(label==='▶ Voir la vidéo sur le site d’origine')link.textContent=es?'▶ Ver el vídeo en el sitio de origen':'▶ Watch the video on the source website';
    else if(label.startsWith('Ouvrir '))link.textContent=(es?'Abrir ':'Open ')+label.slice(7);
    const frame=figure.querySelector('iframe');
    if(frame?.title==='Lecteur vidéo')frame.title=es?'Reproductor de vídeo':'Video player';
  }
}
