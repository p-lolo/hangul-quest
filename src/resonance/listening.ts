import {split,partial} from '../guided.ts'
import {initials} from '../hangul.ts'
export const modes=['Easy','Normal','Hard']
export const logKey='quest.listening.v1'
export const lead=(ko:string)=>[...ko].map(c=>/[가-힣]/.test(c)?initials[Math.floor((c.charCodeAt(0)-44032)/588)]:c).join('')
export function written(ko:string,n:number){
 return split(ko).words.flat().filter(p=>p.keys&&p.start<n).map(p=>p.end<=n?p.char:partial(p.char,n-p.start)).join('')
}
export type Attempt={item?:string,speed?:number,at?:number,mode:number,heard:number,help:number,typos:number,ms:number}
export function band(a:Attempt){
 if(a.help===4||a.mode===0)return '答えを見て練習'
 if(a.help>=2)return '支援あり'
 return a.heard>1?'再聴で完成':'初回で完成'
}
export function history():Attempt[]{
 const raw=localStorage.getItem(logKey)
 if(raw===null)return []
 const rows=JSON.parse(raw)
 if(!Array.isArray(rows)||!rows.every(r=>r&&['mode','heard','help','typos','ms'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)&&r.heard&&r.mode<3&&r.help<=4))throw Error('invalid log')
 return rows
}
export function record(a:Attempt){
 const rows=[...history(),a].slice(-500)
 localStorage.setItem(logKey,JSON.stringify(rows))
 return rows
}
