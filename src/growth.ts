import {localDay} from './trends.ts'

export const growthKey='quest.chronicle.v1'
export const looks=['赤いベレー','星空の車掌','牡丹の韓服','銀河の魔女']
export const jewels=['なし','海のしずく','桜の星','月のかけら']
export const prizes=[...jewels.slice(1),...looks.slice(1)]
export const tiers=['R','R','R','SR','SSR','UR'] as const
export const titles=['旅のはじまり','星の見習い','自力の一歩','星を紡ぐ人','旅の語り手','百駅の達人']
export const level=(xp:number)=>1+Math.floor((Math.sqrt(49+xp*0.4)-7)/2)
export const threshold=(lv:number)=>10*(lv-1)*(lv+6)

export type Daily={n:number,solo:number,wins:number,goal:number}
export type Growth={
  version:1,xp:number,solo:number,tickets:number,days:Record<string,Daily>,last:number,
  owned:number[],look:number,jewel:number,title:number,pin:number[],shelf:number[],
  dates:Record<string,string>,seen:string,curated?:boolean
}
export const fresh=():Growth=>({version:1,xp:0,solo:0,tickets:0,days:{},last:0,owned:[],look:0,jewel:0,title:0,pin:[],shelf:[],dates:{},seen:''})
const count=(a:number,max=1e9)=>Number.isSafeInteger(a)&&a>=0&&a<=max
const list=(a:number[],max:number)=>Array.isArray(a)&&a.every(n=>count(n,max))&&new Set(a).size===a.length
const date=(s:string)=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&new Date(s).toISOString().startsWith(s)
export function decode(text:string|null):Growth{
  if(text===null)return fresh()
  const s:Growth=JSON.parse(text)
  if(s.version!==1||!count(s.xp)||!count(s.solo,s.xp)||!count(s.tickets)||!count(s.last,19)||
    !list(s.owned,5)||!list(s.pin,19)||!list(s.shelf,19)||!count(s.look,3)||!count(s.jewel,3)||
    s.look&&!s.owned.includes(s.look+2)||s.jewel&&!s.owned.includes(s.jewel-1)||!count(s.title,titles.length-1)||
    s.curated!==undefined&&typeof s.curated!=='boolean'||typeof s.seen!=='string'||s.dates?.constructor!==Object||!Object.values(s.dates).every(date)||
    s.days?.constructor!==Object||!Object.entries(s.days).every(([k,d])=>date(k)&&count(d.n)&&count(d.solo,d.n)&&count(d.wins)&&[5,6,12,25,50].includes(d.goal)))
    throw Error('保存形式を確認できません')
  return s
}
export function today(s:Growth,day=localDay()):Daily{
  if(s.days[day])return s.days[day]
  // Practice days, not calendar streaks. The no-hint alternative must also
  // fit a normal session (including a ten-question guided warm-up).
  const recent=Object.keys(s.days).filter(k=>k<day).sort().slice(-7).map(k=>s.days[k].n).sort((a,b)=>a-b)
  const n=recent[Math.floor(recent.length/2)]??10
  const goal=n>=100?50:n>=50?25:n>=24?12:n>=12?6:5
  return {n:0,solo:0,wins:0,goal}
}
export function missions({n,solo,wins,goal}:Daily){
  const target=Math.ceil(goal/5)
  return [
    {text:goal+'文字完成',value:Math.min(n,goal),max:goal},
    {text:'自力で'+target+'文字 または '+goal*2+'文字完成',value:solo>=target?goal*2:Math.min(n,goal*2),max:goal*2},
    {text:'冒険1面 または '+Math.ceil(goal*1.5)+'文字完成',value:wins?Math.ceil(goal*1.5):Math.min(n,Math.ceil(goal*1.5)),max:Math.ceil(goal*1.5)}
  ]
}
export const complete=(d:Daily)=>missions(d).every(m=>m.value===m.max)
export type Reward={xp:number,solo:number,tickets:number,up:boolean,daily:boolean,example?:string}
export function credit(s:Growth,day:string,n:number,solo:number,win:boolean){
  const d=s.days[day]=today(s,day)
  const before=level(s.xp),paid=complete(d)
  s.xp+=n+solo
  s.solo+=solo
  d.n+=n
  d.solo+=solo
  d.wins+=Number(win)
  const daily=!paid&&complete(d)
  const tickets=Number(daily)+level(s.xp)-before
  s.tickets+=tickets
  if(level(s.xp)>=2)s.dates[1]??=day
  if(s.solo>=30)s.dates[2]??=day
  if(level(s.xp)>=5)s.dates[3]??=day
  return {xp:n+solo,solo,tickets,up:level(s.xp)>before,daily}
}
// Remove sold-out tiers before rolling. Split each tier's weight over its remaining items.
export function odds(s:Growth){
  const weights={R:55,SR:27,SSR:13,UR:5}
  const values=tiers.map((tier,i)=>s.owned.includes(i)?0:
    weights[tier]/tiers.filter((t,j)=>tier===t&&!s.owned.includes(j)).length)
  const sum=values.reduce((a,b)=>a+b,0)
  return values.map(v=>sum?v/sum:0)
}
export function draw(s:Growth,r:number){
  if(!s.tickets)return -1
  const weights=odds(s)
  let total=0
  const i=weights.findIndex(w=>(total+=w)>r&&w>0)
  if(i>=0){s.tickets--;s.owned.push(i)}
  return i
}

let state=fresh()
let error=''
const listeners=new Set<()=>void>()
function emit(){for(const notify of listeners)notify()}
export function refreshGrowth(){
  try{state=decode(localStorage.getItem(growthKey));error=''}
  catch{error='成長記録を読み込めません。元の記録は保護されています。'}
  emit()
}
export const snapshot=()=>state
export const warning=()=>error
export function subscribe(notify:()=>void){
  listeners.add(notify)
  return ()=>{listeners.delete(notify)}
}
if(typeof window!=='undefined'){
  refreshGrowth()
  window.addEventListener('storage',e=>{if(!e.key||e.key===growthKey)refreshGrowth()})
}
// No stale React snapshot may spend a ticket. Reread and commit a single value inside
// the origin-wide lock, and only publish the result after the write succeeds.
export async function edit<T>(apply:(s:Growth)=>T,committed?:(value:T)=>void):Promise<T|undefined>{
  try{
    return await navigator.locks.request(growthKey,()=>{
      const next=decode(localStorage.getItem(growthKey))
      const value=apply(next)
      const text=JSON.stringify(next)
      decode(text)
      localStorage.setItem(growthKey,text)
      committed?.(value)
      state=next
      error=''
      emit()
      return value
    })
  }catch{
    error='成長を保存できません。空き容量・保存設定をご確認ください。'
    emit()
  }
}
export const receipts=new WeakMap<object,Reward>()
export function award(key:object,n:number,solo:number,win:boolean,example?:string){
  if(typeof window==='undefined'||!n||receipts.has(key))return
  const day=localDay()
  receipts.set(key,{xp:0,solo,tickets:0,up:false,daily:false})
  void edit(s=>credit(s,day,n,solo,win),reward=>receipts.set(key,{...reward,example}))
}
