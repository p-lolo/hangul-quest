import type {Prompt} from './guided.ts'
import {empty,parts,rank,slower,type Stats} from './learning.ts'

export type Slot='弱点'|'経験不足'|'定着確認'|'自由抽選'
type Pick={item:Prompt,slot:Slot,target:string,reason:string}
type Target={id:string,slot:Slot,words:Prompt[],priority:number,delay:number,reason:string}

function shuffle<T>(values:T[],random:()=>number){
  for(let i=values.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[values[j],values[i]]=[values[i],values[j]]
  }
  return values
}

function target(id:string,words:Prompt[],stats:Stats):Target{
  const stat=stats[id]??empty()
  const r=rank(stat)
  const delay=Math.max(0,slower(stats,id)??0)
  if(r.state==='苦手'||r.state==='ヒント頼り'){
    return {id,words,delay,slot:'弱点',priority:r.solo/r.n,
      reason:id+' · 直近'+r.n+'回のうち自力で'+r.solo+'回'}
  }
  if(r.state==='安定'||r.state==='練習中'){
    return {id,words,delay,slot:'定着確認',priority:Date.parse(stat.day),reason:id+' · 前回 '+stat.day}
  }
  return {id,words,delay,slot:'経験不足',priority:stat.n,reason:id+' · これまでに'+stat.n+'回'}
}

function catalogue(pool:Prompt[],stats:Stats,random:()=>number){
  const groups=new Map<string,Prompt[]>()
  const words:Prompt[]=[]
  const seen=new Set<string>()
  for(const item of pool){
    const text=item.ko.normalize('NFC')
    if(seen.has(text)||!/[가-힣]/.test(text))continue
    seen.add(text)
    words.push(item)
    const ids=new Set<string>()
    for(const char of text)if(/[가-힣]/.test(char)){
      for(const e of parts(char)){
        ids.add(e.id)
        // Include established category-level evidence, never invent extra "unseen" targets.
        if(stats[e.group]?.n>=15)ids.add(e.group)
      }
    }
    for(const id of ids){
      if(!groups.has(id))groups.set(id,[])
      groups.get(id)!.push(item)
    }
  }
  return {words,targets:[...groups].map(([id,list])=>target(id,shuffle(list,random),stats))}
}

// When two targets compete for the only word containing one of them, move the
// earlier choice to another matching word. Search at most the ten chosen slots.
function place(t:Target,selected:Map<string,Target>,seen=new Set<string>()):boolean{
  for(const item of t.words)if(!selected.has(item.ko)){
    selected.set(item.ko,t)
    return true
  }
  for(const item of t.words){
    if(seen.has(item.ko))continue
    seen.add(item.ko)
    const other=selected.get(item.ko)!
    if(place(other,selected,seen)){
      selected.set(item.ko,t)
      return true
    }
  }
  return false
}

function space(out:Pick[],picks:Pick[],random:()=>number){
  // Schedule the most frequent targets first, breaking ties at random.
  while(picks.length){
    const recent=out.slice(-2)
    const count=new Map<string,number>()
    for(const {target} of picks)if(target)count.set(target,(count.get(target)??0)+1)
    shuffle(picks,random).sort((a,b)=>(count.get(b.target)??1)-(count.get(a.target)??1))
    const fresh=(x:Pick)=>!recent.some(p=>p.item===x.item)
    const spaced=(x:Pick)=>!x.target||!recent.some(p=>p.target===x.target)
    const chosen=picks.find(x=>fresh(x)&&spaced(x))??picks.find(fresh)??picks.find(spaced)??picks[0]
    out.push(...picks.splice(picks.indexOf(chosen),1))
  }
}

export function recommend(pool:Prompt[],stats:Stats,random=Math.random):Pick[]{
  const {words,targets}=catalogue(pool,stats,random)
  if(!words.length)return []
  const lookup=new Map(words.map(p=>[p.ko,p]))
  const bags:Pick[][]=[]
  const uses=new Map<string,number>()
  // In small pools distribute each objective across draws of the same words.
  const slots:Slot[]=['弱点','経験不足','定着確認','弱点','経験不足','自由抽選','弱点','経験不足','定着確認','弱点']
  const order:Slot[]=['弱点','定着確認','経験不足','自由抽選']
  // Finish each bag before allowing any word to repeat.
  for(let start=0;start<10;start+=words.length){
    const selected=new Map<string,Target>()
    const size=Math.min(words.length,10-start)
    const take=(slot:Slot)=>{
      const candidates=shuffle(targets.filter(t=>t.slot===slot),random)
      // Only one target can appear four times at distance three in a ten-item run.
      const limit=[...uses.values()].some(n=>n>=4)?3:4
      const crowded=(t:Target)=>Number((uses.get(t.id)??0)>=limit)
      candidates.sort((a,b)=>crowded(a)-crowded(b) || a.priority-b.priority ||
        (uses.get(a.id)??0)-(uses.get(b.id)??0) || b.delay-a.delay)
      const picked=candidates.find(t=>place(t,selected))
      if(picked)uses.set(picked.id,(uses.get(picked.id)??0)+1)
      return !!picked
    }
    let extra=0
    for(const slot of slots.slice(start,start+size).sort((a,b)=>order.indexOf(a)-order.indexOf(b))){
      if(slot!=='自由抽選'&&!take(slot))extra++
    }
    // Fill vacant slots after priority choices.
    for(let n=0;n<extra;n++)if(!take('経験不足'))break
    const choices:Pick[]=[...selected].map(([ko,t])=>({
      item:lookup.get(ko)!,slot:t.slot,target:t.id,reason:t.slot+'　'+t.reason
    }))
    const fresh=shuffle(words.filter(p=>!selected.has(p.ko)),random)
    for(const item of fresh){
      if(choices.length===size)break
      choices.push({item,slot:'自由抽選',target:'',reason:'自由抽選　選んだ範囲からおさらい'})
    }
    bags.push(choices)
  }
  // Arrange the final (possibly incomplete) bag first. The fuller bags have
  // more freedom to avoid repeating one of its words at the boundary.
  const out:Pick[]=[]
  for(const bag of bags.reverse())space(out,bag,random)
  if(bags.length>1)out.reverse()
  // Two words cannot satisfy the gap. Vary the bag boundary even for a fixed RNG.
  if(words.length===2&&out.every((p,i)=>!i||out[i-1].item!==p.item)){
    ;[out[4],out[5]]=[out[5],out[4]]
  }
  return out
}
