import type {Entry,Segment} from './history.ts'
import {empty,rank} from './learning.ts'

export function localDay(d=new Date()){
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
// Stored calendar dates are independent of DST and later timezone changes.
export function shiftDay(day:string,offset:number){
  return new Date(Date.parse(day)+86400000*offset).toISOString().slice(0,10)
}

export function streak(entries:Entry[],today:string){
  const days=new Set(entries.map(e=>e.day))
  let day=days.has(today)?today:shiftDay(today,-1),n=0
  while(days.has(day)){n++;day=shiftDay(day,-1)}
  return n
}

export const percent=(n:number,total:number)=>total?Math.round(100*n/total)+'%':'未計測'
export const duration=(ms:number)=>{
  if(ms>0&&ms<1000)return '1秒未満'
  const seconds=Math.round(ms/1000)
  return seconds<60?seconds+'秒':Math.floor(seconds/60)+'分'+seconds%60+'秒'
}
export const average=(ms:number,n:number)=>n?(ms/n/1000).toFixed(2)+'秒':'未計測'
export function summary(entries:Entry[],mode?:'fixed'|'recall'){
  const sum={active:0,keys:{} as Record<string,number>,presses:0,physical:false,n:0,ok:0,solo:0,help:0,time:0,duration:0,completed:0,correct:0}
  for(const e of entries){
    sum.active+=e.active
    sum.completed+=e.completed
    sum.correct+=e.correct
    if(e.keys){
      sum.physical=true
      for(const [k,n] of Object.entries(e.keys)){
        sum.presses+=n
        sum.keys[k]=(sum.keys[k]??0)+n
      }
    }
    for(const s of mode?[e[mode]]:[e.recall,e.fixed]){
      if(!s)continue
      for(const key of ['n','ok','solo','help','time','duration'] as const)sum[key]+=s[key]
    }
  }
  return sum
}
export function category(segments:Segment[],name:string){
  const stat=empty()
  let last=''
  for(const {groups} of segments){
    const a=groups[name]
    if(!a)continue
    for(const k of ['n','ok','help','time','solo'] as const)stat[k]+=a[k]
    if(last.length<20)last=(a.recent+last).slice(-20)
  }
  stat.recent=[...last].map(v=>({ok:v==='1'||v==='3',help:v==='2'||v==='3',ms:0}))
  return {...stat,state:rank(stat).state,last:last.slice(-10)}
}

export const selfRecall=(e:Entry)=>!!e.recall||e.score?.difficulty==='Hard'

export function comparison(e:Entry,entries:Entry[]){
  if(!e.guide||e.review)return ''
  const now=e.recall??e.fixed
  if(!now?.n)return ''
  const older=entries.find(p=>p.at<e.at&&p.id!==e.id&&p.kind===e.kind&&p.stage===e.stage&&
    !p.review&&p.scope===e.scope&&p.guide===e.guide&&p.ime===e.ime&&
    p.score?.difficulty===e.score?.difficulty&&p.score?.version===e.score?.version)
  const prev=older?.recall??older?.fixed
  if(!prev?.n)return 'この条件では初回です'
  const k=selfRecall(e)?'solo':'ok'
  const diff=Math.round((now[k]/now.n-prev[k]/prev.n)*100)
  return '前回 '+prev[k]+'/'+prev.n+' → 今回 '+now[k]+'/'+now.n+'（'+(diff>0?'+':'')+diff+'ポイント）'
}
