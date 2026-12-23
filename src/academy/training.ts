import {Guided,split} from '../guided.ts'
import {parts,Tutor} from '../learning.ts'
import {vocabulary} from '../vocabulary.ts'
import {phrases} from '../travel.ts'
import {award} from '../growth.ts'
import {localDay,shiftDay} from '../trends.ts'
import {adaptive,load,material,median,Tracker,weak} from './mastery.ts'
import {deck,glyph} from '../questions.ts'

export const halls=['もくもく自習室','魔法図書館','魔力炉','決闘場','鏡の回廊','星空の塔','音楽堂','大講堂','魔法筆記室']
export const goals=[
 '一文字ずつ、好きなガイドで練習します。時間制限はありません。',
 '苦手なキーを含む3語を浄化。最初は英字、次は位置、最後は自力で別の語へ。',
 '60秒間、正しい打鍵で炎を育てよう。連続成功で炉の光が強くなります。',
 '一度でもミスしたら記録が確定。何打続けて魔物を倒せるかな？',
 '前回と同じ5語を同じ順番・位置ガイドで。自分の残像と走ろう。',
 'ガイドなしで5つの星を結ぼう。ヒントを使っても最後まで練習できます。',
 '光の輪と音が重なる瞬間に打鍵。拍を外しても誤打にはなりません。',
 '60秒・ガイドなしの共通試験。速さと正確さの両方で昇級します。',
 '韓国語IMEで単語から短文へ。変換を確定して「提出」。IMEがなければ組立練習へ。'
]
export const icons=['☕','✧','♨','⚔','♢','☾','♫','♛','✎']
export const times=['自由','約1分','60秒','記録挑戦','約1分','約2分','約1分','60秒','約2分']
export const ranks=['F','E','D','C','B','A','S','SS','SSS']
export const tracks=['入門','文字組立','今日のおすすめ','苦手','単語','短文','範囲指定']
const texts=(rows:string)=>rows.split('|').map((s,i)=>{const [ko,ja]=s.split(':');return {ko,ja,id:'school'+i,category:'学校'}})
const starter=texts('나:わたし|가다:行く|아이:子ども|오이:きゅうり|우유:牛乳')
const compose=texts('한:一つの|국:スープ|봄:春|괜찮아요:大丈夫です|여행:旅行')
const fixed=texts('커피:コーヒー|공항:空港|바다:海|기차:列車|한국:韓国')
const writing=texts('커피:コーヒー|커피를:コーヒーを|커피를 마셔요:コーヒーを飲みます|같이 가요:一緒に行きましょう')
const exam=texts('학교:学校|과일:果物|창문:窓|여행:旅行|원하는 시간:希望の時間|괜찮아요:大丈夫です|한강:漢江|서울역:ソウル駅|광장시장:広蔵市場|기차표:列車の切符|책을 읽어요:本を読みます|친구와 함께:友達と一緒に')
const examples:Record<string,string>={Q:'빵:パン|오빠:お兄さん|예뻐요:きれいです',W:'짜요:塩辛いです|진짜:本当|찜:蒸し料理',E:'딸기:いちご|떡:餅|뜨거워요:熱いです',O:'얘기:話|걔:あの子|얘기해요:話しましょう',P:'예:はい|시계:時計|계란:卵',T:'쌀:米|싸요:安いです|있어요:あります',R:'꽃:花|아까:さっき|가끔:ときどき'}
const extra=texts(Object.values(examples).join('|')+'|짜장면:ジャージャー麺|카페:カフェ|키:背丈|코:鼻|휴지:ちり紙|유리:ガラス|주스:ジュース|파도:波|표:切符|버터:バター|초콜릿:チョコレート')
const repertoire=[...vocabulary,...extra,...phrases]
export function library(k:string){
 const hits=repertoire.filter(p=>split(p.ko).code.includes(k))
 return hits.filter((p,i)=>hits.findIndex(q=>q.ko===p.ko)===i).sort((a,b)=>a.ko.length-b.ko.length).slice(0,3)
}
export function lessons(i:number,k:string,track=0){
 if(i===1||(!i&&track===3))return library(k)
 if(i===4)return fixed
 if(i===7)return Array.from({length:20},()=>exam).flat()
 if(i===8)return writing
 if(!i){
  if(!track)return starter
  if(track===1)return compose
  if(track===5){
    const draw=deck(phrases.map((_,i)=>String(i)))
    return Array.from({length:5},()=>phrases[Number(draw())])
  }
  if(track===4){
    const draw=deck(vocabulary.map((_,i)=>String(i)))
    return Array.from({length:10},()=>vocabulary[Number(draw())])
  }
 }
 const state=load()
 const pool=i===2||i===3?Array.from({length:20},()=>adaptive(vocabulary,10,state)).flat():
   adaptive(vocabulary,i?5:10,state)
 return pool
}
export type Axes={kpm:number,spm:number,error:number,solo:number,tail:number|null,vowel:number|null,keys:number,letters:number,tailN:number,vowelN:number}
export function rank(a:Axes){
 const gates=[[10,40,20],[25,60,35],[40,70,50],[65,80,65],[95,88,75],[130,93,85],[175,96,90],[220,98,95]]
 return gates.filter(([speed,acc,solo])=>a.kpm>=speed&&100-a.error>=acc&&a.solo>=solo).length
}
export const bookKey='quest.academy.records.v1'
export const blank=()=>({v:1,set:1,ghost:[] as number[],scores:{} as Record<string,number>,tests:[] as {date:string,a:Axes}[],best:-1})
function read(){
 const raw=localStorage.getItem(bookKey)
 if(raw===null)return blank()
 const b:ReturnType<typeof blank>=JSON.parse(raw)
 const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
 const length=fixed.reduce((n,q)=>n+split(q.ko).code.length,0)
 if(b.v!==1||b.set!==1||!Array.isArray(b.ghost)||b.ghost.length!==0&&b.ghost.length!==length||
    !b.ghost.every((v,i)=>count(v)&&(!i||v>=b.ghost[i-1]))||
    b.scores?.constructor!==Object||!Object.values(b.scores).every(count)||
    !Array.isArray(b.tests)||b.tests.length>52||!b.tests.every(({a,date})=>
      typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&new Date(date).toISOString().startsWith(date)&&
      [a.kpm,a.spm,a.keys,a.letters,a.tailN,a.vowelN].every(count)&&a.keys>=a.kpm&&a.letters===a.spm&&
      [a.error,a.solo].every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&
      (a.tailN?a.tail!==null&&count(a.tail):a.tail===null)&&(a.vowelN?a.vowel!==null&&count(a.vowel):a.vowel===null))||
    !Number.isInteger(b.best)||b.best< -1||b.best>=ranks.length)throw Error()
 return b
}
export function records(){try{return read()}catch{return blank()}}
export function advise(){
 const s=load(),k=weak(s)
 if(!k)return {k:'j',id:0,msg:'はじめは自習室で、一緒に「나」を打ってみよう。'}
 const p=s.keys[k]
 if(p.n<5)return {k,id:0,msg:glyph(k)+' はまだ '+p.n+' 回。入門で少しずつ練習しよう。'}
 const mix=Object.entries(p.mix).sort((a,b)=>b[1]-a[1])[0]
 return {k,id:1,msg:glyph(k)+' は初打で '+p.ok+' / '+p.n+' 回成功。'+(mix?glyph(mix[0])+' と混同 '+mix[1]+'回。':'別の語でも試そう。')}
}
export class Training{
 run:Guided
 tutor=new Tutor()
 meter:Tracker
 previous=records()
 elapsed=0
 last=0
 since=0
 ticks:number[]=[]
 tails:number[]=[]
 vowels:number[]=[]
 hits=0
 misses=0
 beatHits=0
 completed=0
 solo=0
 done=false
 paused=false
 stopped=false
 support=false
 peek=false
 continuous=false
 freeGuide=1
 official=false
 promoted=false
 unsaved=false
 draft=''
 imeWrong=false
 imeHelp=0
 constructor(public id:number,public key:string,public track:number,public ime:boolean,public offset:number,items=lessons(id,key,track),guide=1){
  this.freeGuide=guide
  this.run=new Guided({items,count:items.length,battle:true})
  this.meter=new Tracker(halls[id]+(id===8?'組立':''))
  this.tutor.begin(this.run.part!.char,this.guide,0)
 }
 get guide(){return this.id===0?this.freeGuide:this.id===1?[1,3,6][this.run.completed]??6:[5,7].includes(this.id)?6:3}
 get timed(){return this.id===2||this.id===7}
 get remaining(){return Math.max(0,Math.ceil((60000-this.elapsed)/1000))}
 beatClock:()=>number|undefined=()=>undefined
 get phase(){return (((this.beatClock()??this.elapsed)-this.offset)%600+600)%600/600}
 get count(){return this.tutor.session.fixed.all.n+this.tutor.session.recall.all.n}
 get progress(){return this.ime?this.run.completed:this.run.hits}
 get lastWeek(){
   const today=localDay(),monday=shiftDay(today,-((new Date(today).getUTCDay()+6)%7))
   return this.previous.tests.find(t=>t.date<monday&&t.date>=shiftDay(monday,-7))
 }
 get axes():Axes{
  const n=this.hits+this.misses
  return {kpm:this.hits,spm:this.completed,error:n?100*this.misses/n:100,solo:this.completed?100*this.solo/this.completed:0,tail:median(this.tails),vowel:median(this.vowels),keys:n,letters:this.completed,tailN:this.tails.length,vowelN:this.vowels.length}
 }
 tick(now:number){
  if(!this.stopped&&!this.done)this.elapsed+=Math.max(0,now-this.last)
  this.last=now
  if(this.timed&&this.elapsed>=60000&&!this.done){this.elapsed=60000;this.finish(true)}
 }
 freeze(value:boolean,now:number){
  this.tick(now);this.stopped=value
 }
 help(){
  if([4,7].includes(this.id))return
  this.peek=!this.peek;this.tutor.setManual(this.peek)
  if(this.peek&&(this.id!==1||this.run.completed===2))this.support=true
 }
 input(key:string,now:number){
  this.tick(now)
  if(this.done||this.stopped||this.ime)return
  const run=this.run,expected=run.expected,part=run.part!,word=run.current
  const offset=run.index-part.start
  const guide=this.guide
  const event=run.press(key)
  if(!event)return
  const ok=event!=='miss',end=event==='finish'||event==='strike'
  this.meter.press(expected,key,part.char,guide,this.tutor.assistedHere,ok,this.elapsed,material(word.ko),end)
  this.tutor.attempt(ok,this.elapsed)
  if(ok){
    this.hits++
    if(this.id===6&&Math.min(this.phase,1-this.phase)<=.2)this.beatHits++
    if(this.id===4)this.ticks.push(Math.round(this.elapsed))
    if(this.id===7&&expected!==' '){
     const role=parts(part.char).find(p=>p.end===offset+1)
     if(role){
      if(role.role===2)this.tails.push(Math.round(this.elapsed-this.since))
      if(role.role===1&&role.keys.length===2)this.vowels.push(Math.round(this.elapsed-this.since))
      this.since=this.elapsed
     }
    }
    if(expected===' ')this.since=this.elapsed
    if(end||event==='star'||expected===' '){
      this.peek=false
      if(!run.done)this.tutor.begin(run.part!.char,this.guide,this.elapsed)
    }
  }else this.misses++
  if(!this.id&&this.continuous&&run.done){
    const next=this.track===6?run.course.items:lessons(0,this.key,this.track)
    this.run=new Guided({items:next,count:next.length,battle:true})
    this.run.best=run.best
    this.run.combo=run.combo
    this.tutor.begin(this.run.part!.char,this.guide,this.elapsed)
    return 'strike'
  }
  if(this.id===3&&!ok||run.done)this.finish(true)
  return event
 }
 submit(value:string){
  if(!this.ime||this.done||this.stopped)return
  this.imeWrong=value.normalize('NFC')!==this.run.current.ko
  if(this.imeWrong)return false
  this.draft=''
  this.imeHelp+=value.normalize('NFC').match(/[가-힣]/g)?.length??0
  const r=this.run
  if(++r.completed===r.course.count)this.finish(true)
  else {r.current=r.course.items[r.completed];r.line=split(r.current.ko)}
  return true
 }
 finish(complete=false){
  if(this.done)return
  this.done=true
  this.meter.flush(true)
  this.completed=this.ime?this.imeHelp:this.count
  this.solo=this.tutor.session.fixed.all.solo+this.tutor.session.recall.all.solo
  award(this,this.completed,this.solo,false,this.tutor.breakthrough)
  this.official=(complete||!this.id&&this.continuous&&this.completed>0)&&(this.id!==7||this.hits+this.misses>0)&&!(this.id===5&&this.support)
  if(!this.official)return
  try{
   const b=read()
   const n=this.id===3?this.run.best:this.id===6?this.beatHits:this.id===2?this.hits:this.completed
   const which=this.ime?'ime':this.id
   b.scores[which]=Math.max(n,b.scores[which]??0)
   if(this.id===4)b.ghost=this.ticks
   if(this.id===7){
     const r=rank(this.axes)
     this.promoted=r>b.best&&r>0
     b.best=Math.max(b.best,r)
     b.tests=[{date:localDay(),a:this.axes},...b.tests].slice(0,52)
   }
   localStorage.setItem(bookKey,JSON.stringify(b))
  }catch{this.unsaved=true}
 }
}

// Fixed sources only. Live weak-key selections reuse these entries.
export const voiceSources={starter,compose,words:vocabulary,phrases,extra,fixed,writing,exam}
