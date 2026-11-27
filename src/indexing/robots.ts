/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Finite robots.txt rules: agent groups, longest match, Allow tie, * and $.
 * Conservative on fetch failures; robots.txt is not access authorization. */
export function parseRobots(text:string,agent='senseindexer'){
  type Group={agents:string[];rules:Array<{allow:boolean;path:string}>};
  const groups:Group[]=[];let group:Group|undefined,hasRules=false;
  const sitemaps:string[]=[];
  for(const line of text.split(/\r?\n/)){
    const match=line.replace(/#.*/,'').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);if(!match)continue;
    const key=match[1].toLowerCase(),value=match[2];
    if(key==='sitemap'){sitemaps.push(value);continue;}
    if(key==='user-agent'){
      if(!group||hasRules){group={agents:[],rules:[]};groups.push(group);hasRules=false;}
      group.agents.push(value.toLowerCase());
    }else if(group&&['allow','disallow'].includes(key)){
      hasRules=true;if(value.startsWith('/'))group.rules.push({allow:key==='allow',path:value});
    }
  }
  const specific=groups.filter(g=>g.agents.some(a=>a!=='*'&&agent.toLowerCase().includes(a)));
  const selected=specific.length?specific:groups.filter(g=>g.agents.includes('*'));
  const rules=selected.flatMap(g=>g.rules);
  const normalize=(s:string)=>encodeURI(s).replace(/%25([\da-f]{2})/gi,'%$1').replace(/%([\da-f]{2})/gi,(_,h)=>{
    const c=String.fromCharCode(parseInt(h,16));return /[a-z\d_.~-]/i.test(c)?c:`%${h.toUpperCase()}`;
  });
  return {sitemaps,allows(url:string){
    const u=new URL(url),target=normalize(u.pathname+u.search);
    const matches=rules.flatMap(rule=>{
      const path=normalize(rule.path),end=path.endsWith('$');
      const escaped=(end?path.slice(0,-1):path).split('*').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*');
      return new RegExp('^'+escaped+(end?'$':'')).test(target)?[{...rule,length:Buffer.byteLength(path.replace(/[*$]/g,''))}]:[];
    }).sort((a,b)=>b.length-a.length||Number(b.allow)-Number(a.allow));
    return matches[0]?.allow??true;
  }};
}
