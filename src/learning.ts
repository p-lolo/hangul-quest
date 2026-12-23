import {decompose,toKeys} from './hangul.ts'

export const roles=['初声','中声','終声']
export const groups=['基本子音','激音','濃音','単打母音','Shift母音','複合母音','単一パッチム','複合パッチム']
export function parts(char:string){
  const {initial,vowel,final}=decompose(char)
  let start=0
  return [initial,vowel,final].filter(Boolean).map((letter,role)=>{
    const keys=toKeys(letter)
    const group=groups[role===0?('ㅋㅌㅍㅊ'.includes(letter)?1:'ㄲㄸㅃㅆㅉ'.includes(letter)?2:0):
      role===1?(keys.length===2?5:/[A-Z]/.test(keys)?4:3):keys.length===2?7:6]
    const item={role,group,letter,id:roles[role]+' '+letter,keys,start,end:start+keys.length}
    start+=keys.length
    return item
  })
}
type Part=ReturnType<typeof parts>[number]
type Sample={ok:boolean,help:boolean,ms:number}
export type Stat={n:number,ok:number,help:number,solo:number,time:number,day:string,recent:Sample[]}
export type Stats=Record<string,Stat>
export const empty=():Stat=>({n:0,ok:0,help:0,solo:0,time:0,day:'',recent:[]})
function day(){
  const d=new Date()
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function add(stats:Stats,id:string,s:Sample){
  const a=stats[id]??=empty()
  a.n++
  a.ok+=Number(s.ok)
  a.solo+=Number(s.ok&&!s.help)
  a.help+=Number(s.help)
  a.time+=s.ms
  a.day=day()
  a.recent.push(s)
  if(a.recent.length>20)a.recent.shift()
}
export function rank(a=empty()){
  const n=a.recent.length
  const ok=a.recent.filter(s=>s.ok).length
  const solo=a.recent.filter(s=>s.ok&&!s.help).length
  const help=a.recent.filter(s=>s.help).length
  const state=n<5?'未評価':n<15?'不慣れ':ok/n<.8?'苦手':help/n>=.3?'ヒント頼り':solo/n>=.9?'安定':'練習中'
  return {state,n,ok,solo,help}
}
export function median(values:number[]){
  if(!values.length)return 0
  const sorted=[...values].sort((a,b)=>a-b)
  return (sorted[Math.floor(sorted.length/2)]+sorted[Math.floor((sorted.length-1)/2)])/2
}
// Use one observation per element, never double-count group or key summaries.
export function slower(stats:Stats,id:string,help=false){
  const group=groups.indexOf(id)
  const role=group<0?id.split(' ')[0]:roles[group<3?0:group<6?1:2]
  const times=(a:Stat)=>a.recent.filter(s=>s.help===help).map(s=>s.ms)
  const ref=Object.keys(stats).filter(k=>k.startsWith(role+' ')&&!k.includes('打目')).flatMap(k=>times(stats[k]))
  const self=stats[id]?times(stats[id]):[]
  return ref.length>=15 && self.length>=5?median(self)-median(ref):null
}
export const studyKey='quest.mastery.v1'
export type Profile={recall:Stats,fixed:Stats}
const fresh=():Profile=>({recall:{},fixed:{}})
function valid(a:Stat){
  return a && [a.n,a.ok,a.solo,a.help,a.time].every(v=>Number.isFinite(v)&&v>=0) &&
    [a.n,a.ok,a.help,a.solo].every(Number.isSafeInteger) && a.n>=1 && a.ok<=a.n && a.solo<=a.ok && a.help<=a.n && /^\d{4}-\d\d-\d\d$/.test(a.day) &&
    Array.isArray(a.recent)&&a.recent.length===Math.min(a.n,20)&&
    a.recent.every(s=>typeof s.ok==='boolean'&&typeof s.help==='boolean'&&Number.isFinite(s.ms)&&s.ms>=0)
}
function snapshot(){
  try{return localStorage.getItem(studyKey)}
  catch{return undefined}
}
function loadProfile(raw:string|null|undefined){
  const result=fresh()
  try{
    const data=JSON.parse(raw??'null')
    if(data?.version===1)for(const mode of ['recall','fixed'] as const){
      for(const [id,a] of Object.entries<Stat>(data[mode]??{})){
        if((groups.includes(id)||roles.includes(id)||/^(初声|中声|終声) [ㄱ-ㅣ]( [12]打目)?$/.test(id)||id==='Shift')&&valid(a))
          result[mode][id]={n:a.n,ok:a.ok,help:a.help,solo:a.solo,time:a.time,day:a.day,
            recent:a.recent.map(({ok,help,ms})=>({ok,help,ms}))}
      }
    }
  }catch{ /* offline or invalid record */ }
  return result
}
function totals(){
  return {all:empty(),duration:0,intervals:0,gaps:0,stats:{} as Stats}
}
export const stageAt=(elapsed:number)=>Math.min(3,Math.floor(Math.max(0,elapsed)/2000))
export class Tutor {
  session={recall:totals(),fixed:totals()}
  breakthrough=''
  private original=snapshot()
  profile=loadProfile(this.original)
  // Never overwrite a newer save, including a reset made in another tab.
  private persist(){
    if(this.original===undefined || this.original!==snapshot())return false
    try{
      if(this.original && !this.written && JSON.parse(this.original)?.version!==1)return false
      const next=JSON.stringify({version:1,...this.profile})
      localStorage.setItem(studyKey,next)
      this.original=next
      this.written=true
      return true
    }catch{return false}
  }
  private written=false
  saved=true
  private hintAt=0
  private at=0
  private start=0
  private stopped:number|null=null
  private first:number[]=[]
  private errors=new Set<number>()
  private assisted=new Set<number>()
  private last=0
  private gap=0
  private tries=0
  private elements:Part[]=[]
  private mode:'recall'|'fixed'='fixed'
  private offset=0
  stage=0
  manual=false
  constructor(public review=false){}
  begin(char:string,level:number,now:number){
    char=char.normalize("NFC")
    this.elements=/^[가-힣]$/.test(char)?parts(char):[]
    this.mode=level===7?'recall':'fixed'
    this.start=this.hintAt=this.at=this.last=now
    this.first=[]
    this.assisted.clear()
    this.errors.clear()
    this.tries=this.offset=this.gap=this.stage=0
    this.manual=false
    this.guide(level)
  }
  switch(level:number,now:number){
    this.manual=false
    this.hintAt=now
    this.stage=0
    if(level===7 && !this.tries && !this.assisted.size)this.mode='recall'
    this.guide(level)
  }
  guide(level:number){
    if(level!==7){
      this.mode='fixed'
      if(level!==6)this.reveal()
    }
  }
  reveal(){
    for(const part of this.elements)if(part.end>this.offset)this.assisted.add(part.role)
  }
  setManual(open:boolean){
    this.manual=open
    if(open)this.reveal()
  }
  wait(now:number){
    return this.stage>=3 || this.stopped!==null || !this.elements.length?Infinity:this.hintAt+2000*(this.stage+1)-now
  }
  tick(now:number,mark=true){
    if(this.stopped!==null || !this.elements.length)return
    this.stage=stageAt(now-this.hintAt)
    if(this.stage&&mark)this.reveal()
  }
  pause(state:boolean,now:number){
    if(state && this.stopped===null)this.stopped=now
    if(!state && this.stopped!==null){
      const gap=now-this.stopped
      this.start+=gap;this.at+=gap;this.hintAt+=gap;this.last+=gap
      this.stopped=null
    }
  }
  get assistedHere(){
    const part=this.elements.find(p=>this.offset<p.end)
    return !!part&&this.assisted.has(part.role)
  }
  attempt(ok:boolean,now:number,checkClock=true){
    const part=this.elements.find(p=>this.offset<p.end)
    if(!part || this.stopped!==null)return
    if(this.mode==='recall'&&checkClock)this.tick(now)
    if(this.tries)this.gap+=now-this.last
    this.last=now
    this.tries++
    this.first[part.role]??=Math.round(now-this.at)
    if(!ok){this.errors.add(this.offset);return}
    this.offset++
    this.at=this.hintAt=now
    this.stage=0
    this.manual=false
    if(this.offset!==this.elements.at(-1)!.end)return
    const out=this.session[this.mode]
    out.duration+=now-this.start
    out.gaps+=this.gap
    out.intervals+=this.tries-1
    add({all:out.all},'all',{ok:!this.errors.size,help:!!this.assisted.size,ms:this.first[0]})
    if(!this.errors.size&&!this.assisted.size&&!this.breakthrough){
      // Identify a previously missed/assisted jamo without retaining typed text.
      const prior=this.elements.find(e=>{
        const last=this.profile[this.mode][e.id]?.recent.at(-1)
          ??this.profile[this.mode==='recall'?'fixed':'recall'][e.id]?.recent.at(-1)
        return last&&(last.help||!last.ok)
      })
      if(prior)this.breakthrough=prior.id
    }
    for(const stats of this.review?[out.stats]:[out.stats,this.profile[this.mode]]){
      for(const e of this.elements){
        const s={ok:true,help:this.assisted.has(e.role),ms:this.first[e.role]}
        for(let i=e.start;i<e.end;i++){
          const ok=!this.errors.has(i)
          s.ok&&=ok
          add(stats,e.id+' '+(i-e.start+1)+'打目',{...s,ok})
        }
        for(const id of [e.id,e.group,roles[e.role]])add(stats,id,s)
        if(/[A-Z]/.test(e.keys))add(stats,'Shift',s)
      }
    }
    if(!this.review)this.saved=this.persist()
  }
  reset(){
    this.profile=fresh()
    try{localStorage.removeItem(studyKey);this.original=null;this.saved=true}
    catch{this.saved=false}
  }
}
