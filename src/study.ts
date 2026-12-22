import {candidates,courses,type Settings} from './questions.ts'
import {phrases} from './travel.ts'
import {vocabulary} from './vocabulary.ts'
import {stages} from './lesson.ts'
import {sets} from './words.ts'

export type GuideChoice={kind:'guide',sentences:boolean,category:string,count:number,hint:number}
export type Study=GuideChoice|{kind:'free'}|{kind:'course',index:number,review:boolean,hint:number}|
  {kind:'academy',index:number,hint:number}|{kind:'ime',index:number}
const key='quest.study.v1'
const initial:GuideChoice={kind:'guide',sentences:false,category:'',count:10,hint:1}
export function options(s:GuideChoice){
  return (s.sentences?phrases:vocabulary).filter(p=>!s.category||p.category===s.category)
}
export function readStudy(last:Settings|null):Study{
  // 3-D のフリープレイ設定は移行も上書きもせず、従来のキーから参照する。
  const fallback=last && candidates(last).length?{kind:'free'} as const:initial
  try{
    const s=JSON.parse(localStorage.getItem(key)??'null')
    if(!s) return fallback
    const index=Number.isInteger(s.index) && s.index>=0
    if(s.kind==='ime' && index && s.index<sets.length) return s
    if(![1,2,3,4,5,6].includes(s.hint) && !(s.hint===7 && ['guide','course'].includes(s.kind))) return fallback
    if(s.kind==='guide' && [0,5,10].includes(s.count) && typeof s.sentences==='boolean' &&
      typeof s.category==='string' && options(s).length) return s
    if(s.kind==='course' && index && s.index<courses.length && typeof s.review==='boolean') return s
    if(s.kind==='academy' && index && s.index<stages.length) return s
  }catch{ /* 保存禁止・破損時も開始可能 */ }
  return fallback
}
export function storeStudy(s:Study){
  try{localStorage.setItem(key,JSON.stringify(s))}catch{ /* このページの間はメモリで保持 */ }
}
export function summary(s:Study,last:Settings|null){
  switch(s.kind){
    case 'guide':return (s.category?s.category+'の':'ガイド付き')+(s.sentences?'短文':'単語')+' · '+(s.count?s.count+'問':'連続')
    case 'course':return courses[s.index][0]+(s.review?'まで復習':'')
    case 'academy':return '入門 · '+stages[s.index].name
    case 'ime':return '単語の冒険 · 韓国語入力 コース '+(s.index+1)
    case 'free':return last?last.target+(last.target==='単語'?'（韓国語入力）':'')+' · '+(last.count?last.count+'問':'無制限')+(last.minutes?' / '+last.minutes+'分':''):'フリープレイ'
  }
}
