import {award} from './growth.ts'
import {route} from './route.ts'
import {rank,scoreVersion,type AdventureScore,type Difficulty} from './adventureScore.ts'
import {groups,type Stat,type Tutor} from './learning.ts'

export type Counts=Pick<Stat,'n'|'ok'|'solo'|'help'|'time'> // time は初動の合計 ms
export type Breakdown=Counts & {
  // 古い順の直近最大20試行。0=誤打、1=自力正解、2=支援あり誤打、3=支援あり正解
  recent:string
}
export type Segment=Counts & {
  duration:number // 完成までの合計 ms
  groups:Record<string,Breakdown> // learning.ts の groups および Shift。0件はキーなし
}
export const kinds=['冒険','空港バトル','ガイド練習','おすすめ練習','基礎レッスン','単語の冒険','全キーレッスン','フリープレイ'] as const
export type Entry={
  id:string
  at:number // 完了時刻 Date.now()
  day:string // 完了時の現地 YYYY-MM-DD
  kind:typeof kinds[number]
  stage:number|null // 冒険・基礎・単語・全キーの0始まり
  scope:string // 比較用の範囲識別子
  review:boolean
  ime:boolean
  guide:number // 1-6固定、7想起、0混合、IMEは英字あり1/なし6
  active:number // 実働ms
  keys:Record<string,number>|null // A-Z, Space の打鍵数、IMEはnull
  completed:number // 完了問題数
  correct:number // 初回正解問題数
  fixed:Segment|null
  recall:Segment|null
  score?:AdventureScore // 旧履歴と冒険以外は項目自体を持たない
}
export type Receipt={readonly adventureStage?:number,entry:Entry|null,saved:boolean,previousBest?:AdventureScore}

// Each completion stores just one score. Derive the best from that same record so
// removing history, importing a backup and completing in other tabs stay in sync.
export function bestFor(entries:Entry[],stage:number,difficulty:Difficulty){
  let best:AdventureScore|undefined
  for(const e of entries){
    const score=e.score
    if(e.kind!=='冒険'||e.stage!==stage||e.review||score?.difficulty!==difficulty||
      score.version!==scoreVersion||!score.max)continue
    // The same stage may draw a different number of syllables on replay.
    if(!best||score.points*best.max>best.points*score.max)best=score
  }
  return best
}

export const historyPrefix='quest.history.v1.'
const maxRows=20000
const idPattern=/^[0-9a-f]{32}$/

function unique(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
}
function envelope(entries:Entry[]){
  return JSON.stringify({version:1,count:entries.length,entries})
}
function requireValid(ok:unknown,message='学習記録の内容を確認できません。'):asserts ok{
  if(!ok)throw Error(message)
}
function object(value:unknown){
  return !!value && typeof value==='object' && !Array.isArray(value)
}
function shape(value:object,fields:string){
  const keys=fields.split(' ')
  return object(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
}
function count(n:number,max=10000000){
  return Number.isSafeInteger(n)&&n>=0&&n<=max
}
function validateCounts(a:Counts){
  requireValid(count(a.n)&&a.n>0&&count(a.ok,a.n)&&count(a.help,a.n)&&count(a.solo,a.ok)&&
    a.solo+a.help<=a.n&&a.ok-a.solo<=a.help&&count(a.time,1e12))
}
function validateSegment(s:Segment){
  requireValid(shape(s,'n ok solo help time duration groups')&&count(s.duration,1e12)&&object(s.groups))
  validateCounts(s)
  let initial=0,vowels=0,final=0
  for(const [id,a] of Object.entries(s.groups)){
    requireValid([...groups,'Shift'].includes(id)&&shape(a,'n ok solo help time recent'))
    validateCounts(a)
    requireValid(typeof a.recent==='string'&&/^[0-3]+$/.test(a.recent)&&a.recent.length===Math.min(20,a.n))
    const codes=[...a.recent]
    const totals=[a.n-a.solo-a.help,a.solo,a.help-a.ok+a.solo,a.ok-a.solo]
    requireValid(totals.every((n,i)=>codes.filter(c=>Number(c)===i).length<=n))
    if(id==='Shift')requireValid(a.n<=s.n*3)
    else if(groups.indexOf(id)<3)initial+=a.n
    else if(groups.indexOf(id)<6)vowels+=a.n
    else final+=a.n
  }
  requireValid(initial===s.n&&vowels===s.n&&final<=s.n)
}
function validateScore(e:Entry,score:AdventureScore,hits:number){
  requireValid(shape(score,'difficulty version points max rank misses timeLoss mistakeLoss'))
  const {difficulty,version,points,max,misses,timeLoss,mistakeLoss}=score
  const segment=e.recall??e.fixed
  requireValid(e.kind==='冒険'&&!e.review&&!e.ime&&segment!==null&&version===scoreVersion)
  requireValid((difficulty==='Easy'&&e.guide===1&&segment.help===segment.n)||
    (difficulty==='Normal'&&e.guide===7)||(difficulty==='Hard'&&e.guide===6&&segment.help===0))
  requireValid(count(max)&&max===100*segment.n&&count(points,max)&&score.rank===rank(points,max))
  requireValid(count(timeLoss,max)&&count(mistakeLoss,max)&&points+timeLoss+mistakeLoss===max)
  const missedLetters=segment.n-segment.ok
  requireValid(count(misses,hits-2*segment.n)&&misses>=missedLetters&&(misses===0)===(missedLetters===0))
  requireValid(mistakeLoss<=20*misses&&max-points>=20*missedLetters)
}
function validate(e:Entry){
  const fields='id at day kind stage scope review ime guide active keys completed correct fixed recall'
  requireValid(shape(e,e?.score===undefined?fields:fields+' score'))
  requireValid(typeof e.id==='string'&&idPattern.test(e.id)&&typeof e.scope==='string'&&/^[a-f0-9]{16}$/.test(e.scope))
  requireValid(count(e.at,253402214399999)&&typeof e.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.day))
  const day=Date.parse(e.day+'T00:00:00Z')
  requireValid(Number.isFinite(day)&&new Date(day).toISOString().startsWith(e.day)&&e.at-day>=-14*3600000&&e.at-day<36*3600000)
  const stages:Partial<Record<Entry['kind'],number>>={'冒険':route.length,'基礎レッスン':4,'全キーレッスン':13,'単語の冒険':2}
  requireValid(kinds.includes(e.kind)&&(stages[e.kind]?e.stage!==null&&count(e.stage,stages[e.kind]!-1):e.stage===null))
  requireValid(typeof e.review==='boolean'&&typeof e.ime==='boolean'&&count(e.guide,7)&&count(e.active,1e12))
  requireValid(count(e.completed)&&e.completed>0&&count(e.correct,e.completed))
  if(e.ime){
    requireValid(e.score===undefined&&(e.kind==='単語の冒険'||e.kind==='フリープレイ')&&e.keys===null&&e.fixed===null&&e.recall===null&&[0,1,6].includes(e.guide))
  }else{
    requireValid(e.kind!=='単語の冒険'&&e.keys!==null&&object(e.keys))
    let hits=0
    for(const [k,n] of Object.entries(e.keys)){
      requireValid(/^([A-Z]|Space)$/.test(k)&&count(n)&&n>0)
      hits+=n
    }
    if(e.fixed!==null)validateSegment(e.fixed)
    if(e.recall!==null)validateSegment(e.recall)
    requireValid(hits>=e.completed&&hits>=2*((e.fixed?.n??0)+(e.recall?.n??0)))
    requireValid(!e.guide||(e.guide===7?e.fixed===null:e.recall===null))
    if(e.score!==undefined)validateScore(e,e.score,hits)
  }
}
function parse(text:string):Entry[]{
  requireValid(text.length<=16000000,'ファイルが大きすぎます。')
  let data
  try{data=JSON.parse(text)}catch{throw Error('学習記録のJSONを読み取れません。')}
  requireValid(data?.version===1,'学習記録の版が違います。')
  requireValid(shape(data,'version count entries')&&Array.isArray(data.entries)&&
    count(data.count,maxRows)&&data.count===data.entries.length,'学習記録の件数を確認してください。')
  const ids=new Set<string>()
  for(const row of data.entries){
    validate(row)
    requireValid(!ids.has(row.id),'同じ完了IDが複数含まれています。')
    ids.add(row.id)
  }
  return data.entries
}
function historyKeys(){
  const keys:string[]=[]
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i)
    if(k?.startsWith(historyPrefix)&&idPattern.test(k.slice(historyPrefix.length)))keys.push(k)
  }
  return keys
}
function canonical(e:Entry){
  return JSON.stringify(e,(_,v)=>object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
}
function difference(current:Map<string,Entry>,rows:Entry[]){
  const added:Entry[]=[]
  for(const row of rows){
    const existing=current.get(row.id)
    if(existing)requireValid(canonical(existing)===canonical(row),'同じ完了IDで内容が異なる記録があります。')
    else added.push(row)
  }
  for(const row of added)current.set(row.id,row)
  return added
}
export function readHistory(onDamage?:(batches:number)=>void){
  let damaged=0
  const current=new Map<string,Entry>()
  for(const k of historyKeys()){
    const text=localStorage.getItem(k)
    // A damaged local batch stays untouched. Backups always fail closed in restore().
    if(text!==null)try{difference(current,parse(text))}catch{damaged++}
  }
  onDamage?.(damaged)
  return [...current.values()].sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id))
}
export function clearHistory(){
  for(const k of historyKeys())localStorage.removeItem(k)
}
export function exportHistory(){
  return envelope(readHistory())
}
function restore(text:string){
  const rows=parse(text)
  const current=new Map(readHistory().map(e=>[e.id,e]))
  const added=difference(current,rows)
  requireValid(current.size<=maxRows,'保存できる件数を超えています。')
  return {added,duplicates:rows.length-added.length}
}
export function previewHistory(text:string){
  const {added,duplicates}=restore(text)
  return {add:added.length,duplicates}
}
export function importHistory(text:string){
  const {added}=restore(text)
  // One atomic write avoids half-restored backups if the storage quota is reached.
  if(added.length)localStorage.setItem(historyPrefix+unique(),envelope(added))
  return added.length
}

type Summary=Tutor['session']['fixed']
function counts(s:Stat):Counts{
  return {n:s.n,ok:s.ok,solo:s.solo,help:s.help,time:Math.round(s.time)}
}
function segment(s?:Summary):Segment|null{
  if(!s?.all.n)return null
  const result:Segment={...counts(s.all),duration:Math.round(s.duration),groups:{}}
  for(const id of [...groups,'Shift']){
    const a=s.stats[id]
    if(a)result.groups[id]={...counts(a),recent:a.recent.map(x=>Number(x.ok)+2*Number(x.help)).join('')}
  }
  return result
}
// Content fingerprint for comparing selected pools. No text or typed answers are retained.
function fingerprint(pool:string[],goal:number,minutes:number){
  let x=2166136261,y=5381
  for(const c of JSON.stringify([goal,minutes,pool.slice().sort()])){
    x=Math.imul(x^c.charCodeAt(0),16777619)
    y=Math.imul(y,33)^c.charCodeAt(0)
  }
  return [x,y].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('')
}
type Setup={
  kind:Entry['kind'],pool:string[],goal:number,guide:number,
  stage?:number,review?:boolean,ime?:boolean,minutes?:number
}
export class HistoryRun implements Receipt{
  get adventureStage(){return this.base.kind==='冒険'?this.base.stage??undefined:undefined}
  entry:Entry|null=null
  saved=true
  previousBest?:AdventureScore
  private active=0
  private since:number|null=null
  private base:Pick<Entry,'kind'|'guide'|'review'|'stage'|'scope'|'ime'|'keys'>
  private correct=0
  private completed=0
  private clean=true
  constructor({kind,guide,pool,goal,stage,review=false,ime=false,minutes=0}:Setup){
    this.base={kind,guide,stage:stage??null,review,ime,scope:fingerprint(pool,goal,minutes),keys:ime?null:{}}
  }
  running(on:boolean,now=performance.now()){
    if(this.entry)return
    if(on)this.since??=now
    else if(this.since!==null){
      this.active+=Math.max(0,now-this.since)
      this.since=null
    }
  }
  guide(level:number){
    if(!this.entry&&this.base.guide!==level)this.base.guide=0
  }
  key(key:string,ok:boolean,complete:boolean){
    const keys=this.base.keys
    if(!keys||this.entry)return
    const k=key===' '?'Space':key.toUpperCase()
    keys[k]=(keys[k]??0)+1
    this.clean&&=ok
    if(complete){
      this.answer(this.clean)
      this.clean=true
    }
  }
  private imeLetters=0
  reward(tutor?:Tutor,win=false){
    const n=(tutor?.session.recall.all.n??0)+(tutor?.session.fixed.all.n??0)
    const solo=(tutor?.session.recall.all.solo??0)+(tutor?.session.fixed.all.solo??0)
    award(this,this.base.ime?this.imeLetters:Math.max(n,this.completed),solo,win,tutor?.breakthrough)
  }
  answer(ok:boolean,word=''){
    if(this.entry)return
    if(ok&&this.base.ime)this.imeLetters+=word.match(/[가-힣]/g)?.length??0
    this.completed++
    if(ok)this.correct++
  }
  finish(tutor?:Tutor,now=performance.now(),date=new Date(),score?:AdventureScore){
    if(this.entry)return
    this.reward(tutor,!!score)
    if(!this.completed)return
    this.running(false,now)
    const fixed=segment(tutor?.session.fixed)
    const recall=segment(tutor?.session.recall)
    const day=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
    if((fixed&&this.base.guide===7)||(recall&&this.base.guide!==7))this.base.guide=0
    // Avoid preserving even the order of first appearances through object key order.
    const keys=this.base.keys&&Object.fromEntries(Object.entries(this.base.keys).sort())
    this.entry={...this.base,keys,id:unique(),at:+date,day,completed:this.completed,correct:this.correct,
      active:Math.round(this.active),fixed,recall}
    if(score?.max)this.entry.score={...score}
    try{
      validate(this.entry)
      if(this.entry.score&&this.entry.stage!==null){
        this.previousBest=bestFor(readHistory(),this.entry.stage,this.entry.score.difficulty)
      }
      // Unique immutable keys, so completing another tab never overwrites this one.
      localStorage.setItem(historyPrefix+this.entry.id,envelope([this.entry]))
    }catch{this.saved=false}
  }
}
