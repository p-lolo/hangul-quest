import {earned,type RecordBook} from './progress.ts'
import {bestFor,type Entry} from './history.ts'
import type {Difficulty} from './adventureScore.ts'
import {localDay} from './trends.ts'

// One append-only value per date. The stamps and pictures always follow the
// journey save. Learning-history imports, resets and dates never unlock them.
export const passportPrefix='quest.passport.v1.'
type Milestone='visit'|'clear'
function key(city:number,kind:Milestone){
  return passportPrefix+city+'.'+kind
}
function dateOf(city:number,kind:Milestone){
  try{
    const date=localStorage.getItem(key(city,kind))
    if(date&&/^\d{4}-\d\d-\d\d$/.test(date)&&new Date(date).toISOString().slice(0,10)===date)return date
  }catch{ /* Unknown and damaged dates are never replaced with today's date. */ }
}
function remember(city:number,kind:Milestone){
  try{
    const id=key(city,kind)
    if(localStorage.getItem(id)===null)localStorage.setItem(id,localDay())
    return !!dateOf(city,kind)
  }catch{return false}
}
export function visit(city:number,book:RecordBook){
  if(book[city*5])return !!dateOf(city,'visit')
  return remember(city,'visit')
}
export function firstClear(city:number,book:RecordBook){
  if(book[city*5+4])return !!dateOf(city,'clear')
  return remember(city,'clear')
}

export const stampNames=['未訪問','訪問','クリア','金','ホログラム']
export function souvenir(city:number,book:RecordBook){
  const won=!!book[city*5+4]
  const day=dateOf(city,'visit')
  const stars=earned(book,city)
  const crowns=book.slice(city*5,city*5+5).filter(b=>b?.crown).length
  const level=won?crowns===5?4:stars===15?3:2:stars||day?1:0
  return {level,stars,crowns,won,day,clearDay:won?dateOf(city,'clear'):undefined}
}

// Keep a real stage and its rate together. A tie keeps the earlier stage number.
export function topStage(entries:Entry[],city:number,mode:Difficulty){
  let top:{stage:number,rank:string,points:number,max:number}|undefined
  for(let stage=city*5;stage<city*5+5;stage++){
    const s=bestFor(entries,stage,mode)
    if(s&&(!top||s.points*top.max>top.points*s.max))top={stage,rank:s.rank,points:s.points,max:s.max}
  }
  return top
}

import {lifeDiaries} from './lifeLessons.ts'
import {regionDiaries} from './regionLessons.ts'
export const diary=[
  ['한국에 여행하러 왔어요. 드디어 도착했어요!','韓国に旅行に来ました。ついに到着です！','여행　旅行','드디어　ついに'],
  ['서울역에서 갈아탔어요. 다음 역이 어디예요?','ソウル駅で乗り換えました。次は何駅ですか？','갈아타다　乗り換える','다음 역　次の駅'],
  ['명동에서 양말을 샀어요. 두 켤레에 만 원이에요.','明洞で靴下を買いました。2足で1万ウォンです。','양말　靴下','두 켤레　2足'],
  ['떡볶이를 먹었어요. 조금 맵지만 맛있어요!','トッポッキを食べました。少し辛いけどおいしいです！','조금　少し','맵다　辛い'],
  ['성수에서 라테를 마셨어요. 거품이 부드러워요.','聖水でラテを飲みました。泡がなめらかです。','거품　泡','부드럽다　なめらかだ'],
  ['한복을 입었어요. 사진 좀 찍어 주세요!','韓服を着ました。写真を撮ってください！','입다　着る','사진을 찍다　写真を撮る'],
  ['홍대에서 공연을 봤어요. 오늘 공연 정말 좋았어요!','弘大でライブを観ました。今日のライブ、すごくよかったです！','공연　公演・ライブ','정말　本当に'],
  ['옷을 입어 봤어요. 이 색이 더 좋아요.','服を試着しました。この色のほうが好きです。','입어 보다　試着する','더　もっと'],
  ['한강의 야경이 예뻐요. 다음에 또 올까요?','漢江の夜景がきれいです。今度また来ましょうか？','야경　夜景','또　また'],
  ['삼각김밥을 샀어요. 봉투는 괜찮아요.','おにぎりを買いました。袋は結構です。','삼각김밥　三角おにぎり','봉투　袋'],
  ['성벽을 따라 걸었어요. 성문이 참 멋있어요!','城壁に沿って歩きました。城門がとてもすてきです！','성벽　城壁','성문　城門'],
  ...lifeDiaries,...regionDiaries
]
