import {rows,shifted,toKeys} from '../hangul.ts'
import {parts} from '../learning.ts'
import {localDay,shiftDay} from '../trends.ts'
import {split,type Prompt} from '../guided.ts'

export const codes=[...rows.join('').toLowerCase(),...Object.keys(shifted)]
export const names=['未観測','苦手','練習中','良好','安定','習得']
export const ledger='quest.academy.v1'
export const count=()=>({n:0,ok:0,solo:0,hints:0,retries:0,unfinished:0})
type Count=ReturnType<typeof count>
export type Sample=Count&{start:number[],next:number[],mix:Record<string,number>}
export function empty():Sample{return {...count(),start:[],next:[],mix:{}}}
type Day={help:boolean,date:string,mode:string,guide:number,keys:Record<string,Sample>}
export type Progress=Sample&{dates:string[],interval:number,due:string,grade:number,slips:number}
export function fresh(){return {v:1,keys:{} as Record<string,Progress>,days:[] as Day[],topics:{} as Record<string,Count>}}
export type Ledger=ReturnType<typeof fresh>
export const median=(a:number[])=>{
 const sorted=[...a].sort((a,b)=>a-b),m=sorted.length>>1
 return !a.length?null:sorted.length%2?sorted[m]:Math.round((sorted[m]+sorted[m-1])/2)
}
const valid=(x:number)=>Number.isSafeInteger(x)&&x>=0
const counts=(v:Count)=>Object.keys(count()).every(k=>valid(v[k as keyof Count]))&&v.solo<=v.ok&&v.ok<=v.n&&v.hints<=v.n&&v.unfinished<=v.n
const date=(s:string)=>/^\d{4}-\d\d-\d\d$/.test(s)&&new Date(s).toISOString().startsWith(s)
const sample=(v:Sample)=>counts(v)&&[v.start,v.next].every(a=>Array.isArray(a)&&a.length<=31&&a.every(valid))&&Object.entries(v.mix).every(([k,n])=>codes.includes(k)&&valid(n))
function decode(raw:string|null):Ledger{
 if(raw===null)return fresh()
 const s:Ledger=JSON.parse(raw)
 if(s.v!==1||!Array.isArray(s.days)||s.days.length>300||s.keys?.constructor!==Object||s.topics?.constructor!==Object||Object.keys(s.topics).length>1800||
    !Object.values(s.topics).every(counts)||!s.days.every(d=>typeof d.help==='boolean'&&date(d.date)&&typeof d.mode==='string'&&valid(d.guide)&&d.keys?.constructor===Object&&Object.entries(d.keys).every(([k,v])=>codes.includes(k)&&sample(v)))||
    !Object.entries(s.keys).every(([k,v])=>codes.includes(k)&&sample(v)&&valid(v.interval)&&date(v.due)&&valid(v.grade)&&v.grade<=5&&valid(v.slips)&&v.n>0&&Array.isArray(v.dates)&&v.dates.length<=32&&v.dates.every(date)))throw Error('invalid')
 return s
}
export let problem=''
export function load(){
 try{return decode(localStorage.getItem(ledger))}catch{problem='習熟度の元データを保護しています。保存設定を確認してください。';return fresh()}
}
export const grade=(s:Progress)=>{
 const a=s.ok/s.n,r=s.solo/s.n
 if(!s.n)return 0
 if(s.n<5)return 2
 if(a<.7)return 1
 if(a<.85||r<.55)return 2
 if(s.n>=20&&s.dates.length>=3&&s.dates[s.dates.length-1]>=shiftDay(s.dates[0],3)&&a>=.95&&r>=.85)return 5
 if(s.n>=10&&s.dates.length>=2&&a>=.9&&r>=.7)return 4
 return 3
}
export function merge(s:Sample,v:Sample){
 for(const key of Object.keys(count()) as (keyof Count)[])s[key]+=v[key]
 for(const key of ['start','next'] as const)s[key]=s[key].concat(v[key]).slice(-31)
 for(const [k,n] of Object.entries(v.mix))s.mix[k]=(s.mix[k]??0)+n
 return s
}
export type Hit={date:string,mode:string,guide:number,key:string,first:boolean,ok:boolean,help:boolean,ms:number,mix:string[],topics:string[],unfinished?:boolean}
export function add(s:Ledger,h:Hit){
 let d=s.days.find(r=>r.date===h.date&&r.mode===h.mode&&r.guide===h.guide&&r.help===h.help)
 if(!d){d={help:h.help,date:h.date,mode:h.mode,guide:h.guide,keys:{}};s.days.unshift(d);s.days.length=Math.min(300,s.days.length)}
 const v=empty()
 v.n=1;v.ok=+h.ok;v.solo=+(h.ok&&!h.help);v.hints=+h.help;v.retries=h.mix.length;v.unfinished=+!!h.unfinished
 if(h.ok)v[h.first?'start':'next'].push(Math.round(h.ms))
 for(const k of h.mix)if(codes.includes(k))v.mix[k]=(v.mix[k]??0)+1
 merge(d.keys[h.key]??=empty(),v)
 const p:Progress=s.keys[h.key]??={...empty(),dates:[],interval:0,due:h.date,grade:0,slips:0}
 merge(p,v)
 if(v.solo){
   if(!p.dates.includes(h.date)){
     if(!p.interval||h.date>=p.due){
       p.interval=Math.min(30,p.interval?2*p.interval:1)
       p.due=shiftDay(h.date,p.interval)
     }
     p.dates.push(h.date);p.dates.sort();p.dates=p.dates.slice(-32)

   }
 }else{p.interval=0;p.due=h.date}
 const target=grade(p)
 if(target>=p.grade||p.grade===2&&target===1){p.grade=target;p.slips=0}
 else if(++p.slips>=2){p.grade=target;p.slips=0}
 for(const key of h.topics){
   const row=s.topics[key]??=count()
   for(const field of Object.keys(count()) as (keyof Count)[])row[field]+=v[field]
 }
}
export function applyBatch(s:Ledger,batch:Hit[]){
 for(const hit of batch)add(s,hit)
 const ids=Object.keys(s.topics)
 for(const key of ids.slice(0,Math.max(0,ids.length-1800)))delete s.topics[key]
}
function save(batch:Hit[]){
 if(!batch.length||typeof window==='undefined')return
 const write=()=>{
   const s=decode(localStorage.getItem(ledger))
   applyBatch(s,batch)
   localStorage.setItem(ledger,JSON.stringify(s));problem=''
 }
 const fail=()=>{problem='習熟度を保存できません。元の記録は変更していません。'}
 try{if(navigator.locks)void navigator.locks.request(ledger,write).catch(fail);else write()}catch{fail()}
}
// A material code is stable even for legacy prompts whose IDs contain the answer.
export function material(text:string){
 let id=0
 for(const c of text)id=(Math.imul(31,id)+c.charCodeAt(0))>>>0
 return (text.includes(' ')?'line.':'word.')+id.toString(36)
}
export class Tracker{
 private buffer:Hit[]=[]
 private at=0
 private offset=0
 private paused:number|null=null
 private previous=''
 private pending?:Hit
 constructor(public mode:string,now=0){this.at=now}
 freeze(stop:boolean,now:number){
   if(stop){this.paused??=now;this.flush()}
   else if(this.paused!==null){this.at+=now-this.paused;this.paused=null}
 }
 press(expected:string,pressed:string,char:string,guide:number,help:boolean,ok:boolean,now:number,id:string,end:boolean){
   if(this.paused!==null)return
   const elapsed=Math.max(0,now-this.at)
   if(!codes.includes(expected)){if(ok){this.at=now;this.offset=0;this.previous=''}return}
   const role=/^[가-힣]$/.test(char)?parts(char).find(p=>this.offset<p.end):undefined
   const topics=[id]
   if([...char].length===1)topics.push('char.'+char)
   if(role)topics.push(role.id)
   if(this.previous)topics.push('pair.'+this.previous+expected)
   const h=this.pending??={date:localDay(),mode:this.mode,guide,key:expected,first:!this.previous,ok,ms:elapsed,mix:[],topics,help}
   h.help||=help
   if(!ok){if(h.mix.length<100)h.mix.push(pressed);return}
   this.buffer.push(h)
   this.pending=undefined;this.previous=end?'':expected
   this.at=now
   this.offset=role&&this.offset+1<toKeys(char).length?this.offset+1:0
   if(end||this.buffer.length>=25)this.flush()
 }
 flush(final=false){
   if(final&&this.pending){this.buffer.push({...this.pending,unfinished:true});this.pending=undefined}
   save(this.buffer.splice(0))
 }
}
export const weak=(s:Ledger)=>Object.entries(s.keys).sort((a,b)=>
 (a[1].grade===1?-1:0)-(b[1].grade===1?-1:0)||a[1].ok/a[1].n-b[1].ok/b[1].n||a[1].solo/a[1].n-b[1].solo/b[1].n)[0]?.[0]
export const weights=[35,25,20,10,10]
export function bucket(p:Progress|undefined,day:string){
 return !p?4:p.grade===1?0:p.due<=day?1:p.grade<=3?2:3
}
export function adaptive(pool:Prompt[],n:number,s:Ledger,random=Math.random,day=localDay()){
 const groups=weights.map(()=>[] as Prompt[])
 for(const item of pool){
   const types:number[]=[...split(item.ko).code].filter(k=>codes.includes(k)).map(k=>bucket(s.keys[k],day))
   // Prefer weakness, then a due review. New keys take precedence over fluent context.
   groups[[0,1,4,2,3].find(i=>types.includes(i))??4].push(item)
 }
 const out:Prompt[]=[]
 while(out.length<n&&out.length<pool.length){
   const w=weights.map((x,i)=>groups[i].length?x:0)
   let draw=random()*w.reduce((a,b)=>a+b,0)
   const active=groups[w.findIndex(x=>(draw-=x)<0)]
   out.push(active.splice(Math.floor(random()*active.length),1)[0])
 }
 return out
}
