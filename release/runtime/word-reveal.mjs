/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Visual reveal of already computed text. Never changes the answer or parses HTML. */
export function startWordReveal(nodes, {delay=28, schedule=setTimeout, cancel=clearTimeout}={}) {
  const entries=nodes.map(node=>({node,text:node.data,words:node.data.match(/\s*\S+\s*|\s+$/gu)??[]}));
  let timer,active=true,index=0,word=0,resolve;
  const finished=new Promise(done=>{resolve=done;});
  function finish(){
    if(!active)return;
    active=false;if(timer!==undefined)cancel(timer);
    for(const entry of entries){entry.node.data=entry.text;if(entry.node.parentElement)entry.node.parentElement.hidden=false;}
    resolve();
  }
  for(const entry of entries){entry.node.data='';if(entry.node.parentElement)entry.node.parentElement.hidden=true;}
  function tick(){
    if(!active)return;
    while(index<entries.length&&word>=entries[index].words.length){index++;word=0;}
    if(index===entries.length){finish();return;}
    const entry=entries[index];if(entry.node.parentElement)entry.node.parentElement.hidden=false;
    entry.node.data+=entry.words[word++];
    timer=schedule(tick,delay);
  }
  tick();return {finished,finish};
}
