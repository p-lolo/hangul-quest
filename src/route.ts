import {adaptive,load} from './academy/mastery.ts'
import {airport,phrases} from './travel.ts'
import {vocabulary} from './vocabulary.ts'
import {lifeAreas} from './lifeLessons.ts'
import {regionAreas} from './regionLessons.ts'
import {areas as original} from './voyageLessons.ts'
import {deck} from './questions.ts'
import type {Course,Prompt} from './guided.ts'

const areas=[...original,...lifeAreas,...regionAreas]
export const cities=[
  {name:'仁川空港',ko:'인천공항',enemy:'ミミック'},
  {name:'ソウル駅',ko:'서울역',enemy:'改札ゴーレム'},
  {name:'明洞',ko:'명동',enemy:'コスメスライム'},
  ...areas.map(a=>a.city)
]
export const code=(i:number)=>Math.floor(i/5)+1+'-'+(i%5+1)

const library=new Map<string,Prompt>([...vocabulary,...phrases].map(p=>[p.ko,p]))
const extra=`수하물:手荷物
세관:税関
탑승구:搭乗口
면세점:免税店
안내소:案内所
환전소:両替所
캐리어:スーツケース
배낭:リュック
우산:傘
지갑:財布
입국:入国
관광객:観光客
숙소:宿泊先
공항철도:空港鉄道
자전거:自転車
자동차:自動車
개찰구:改札口
승강장:ホーム
계단:階段
매표소:切符売り場
엘리베이터:エレベーター
갈아타다:乗り換える
건너다:渡る
돌다:曲がる
노선도:路線図
방향:方向
서울역:ソウル駅
화장품:化粧品
립스틱:口紅
향수:香水
양말:靴下
가격표:値札
백 원:百ウォン
천 원:千ウォン
오천 원:五千ウォン
만 원:一万ウォン
이만 원:二万ウォン
삼천 원:三千ウォン
빨간색:赤色
파란색:青色
검은색:黒
흰색:白
분홍색:ピンク
사이즈:サイズ
안녕히 가세요.:さようなら（帰る人へ）
좋은 하루 보내세요.:よい一日を。
안녕히 계세요.:さようなら（残る人へ）
안내소가 어디예요?:案内所はどこですか？
면세점은 어디에 있어요?:免税店はどこにありますか？
이건 제 짐이에요.:これは私の荷物です。
가방을 잃어버렸어요.:かばんをなくしました。
호텔에 묵을 거예요.:ホテルに泊まる予定です。
관광하러 왔어요.:観光に来ました。
친구와 함께 왔어요.:友達と一緒に来ました。
버스를 타요.:バスに乗ります。
택시로 갈게요.:タクシーで行きます。
계단이 어디예요?:階段はどこですか？
어느 쪽으로 가요?:どちらへ行きますか？
여기서 갈아타세요.:ここで乗り換えてください。
이 열차가 맞아요?:この列車で合っていますか？
이번 역에서 내려요.:この駅で降ります。
향수가 있어요?:香水はありますか？
만 원이에요.:一万ウォンです。
두 개에 얼마예요?:二つでいくらですか？
작은 것도 있어요?:小さいものもありますか？
파란색으로 주세요.:青いものをください。`
for(const line of extra.split('\n')){
  const [ko,ja]=line.split(':')
  if(!library.has(ko)) library.set(ko,{ko,ja,id:'route-'+ko,category:'冒険'})
}
function pool(text:string){
  return text.split('|').map(ko=>{
    const p=library.get(ko)
    if(!p) throw Error(ko)
    return p
  })
}
function stage(name:string,difficulty:number,words:string,lines:string,lineCount:number,boss=false){
  return {name,difficulty,words:pool(words),lines:pool(lines),lineCount,count:boss?8:5}
}
const arrival='한국에 여행하러 왔어요.|일주일 동안 있을 거예요.|일본에서 왔어요.|호텔에 묵을 거예요.|관광하러 왔어요.|친구와 함께 왔어요.'
const baggage='짐을 어디서 찾아요?|짐을 부치고 싶어요.|가방이 안 나와요.|이건 제 짐이에요.|가방을 잃어버렸어요.'
const trains='어디서 갈아타요?|어느 쪽으로 가요?|여기서 갈아타세요.|이 열차가 맞아요?|이번 역에서 내려요.|다음 역이 어디예요?'
const shopping='이걸로 할게요.|선물용으로 싸 주세요.|영수증 주세요.|카드로 할게요.|봉투는 필요 없어요.|교환할 수 있어요?|현금으로 낼게요.'
type Stage=ReturnType<typeof stage>&{intro?:string,ending?:string}
export const route:Stage[]=[
  stage('はじめの挨拶',1,'공항|여권|안녕하세요|감사합니다|반갑습니다|고마워요|실례합니다','한국에 여행하러 왔어요.|안녕히 가세요.|좋은 하루 보내세요.|안녕히 계세요.',1),
  stage('空港の施設',1,'공항|출구|입구|화장실|세관|탑승구|면세점|안내소|환전소','탑승구가 어디예요?|세관은 이쪽인가요?|안내소가 어디예요?|면세점은 어디에 있어요?',1),
  stage('手荷物を探そう',2,'짐|수하물|캐리어|가방|배낭|우산|지갑',baggage,2),
  stage('入国の会話',3,'여권|여행|한국|일본|입국|관광객|숙소',arrival,3),
  stage('ミミック戦',4,'공항|여권|입국|짐|탑승구|가방|세관',arrival+'|'+baggage+'|여권을 보여 주세요.',4,true),
  stage('交通機関',1,'버스|택시|지하철|기차|공항철도|자전거|자동차','버스를 타요.|택시로 갈게요.|택시를 불러 주세요.|서울역까지 가 주세요.',1),
  stage('駅の設備',2,'개찰구|승강장|계단|매표소|엘리베이터|출구|정류장|역','계단이 어디예요?|엘리베이터가 어디예요?|표는 어디서 사요?|화장실이 어디예요?',1),
  stage('移動の動詞',2,'타다|내리다|걷다|가다|오다|갈아타다|건너다|돌다','걸어서 갈 수 있어요?|오른쪽으로 가세요.|왼쪽으로 도세요.|여기서 내려 주세요.',2),
  stage('乗り換え',3,'환승|노선도|방향|출발|도착|서울역',trains,3),
  stage('改札ゴーレム戦',4,'개찰구|환승|교통카드|지하철|승강장|기차|서울역',trains+'|막차가 몇 시예요?|교통카드를 충전해 주세요.|공항철도를 타고 싶어요.',4,true),
  stage('お店の商品',1,'화장품|립스틱|향수|양말|모자|신발|옷|가방','향수가 있어요?|이거 얼마예요?|입어 봐도 돼요?|신어 봐도 될까요?',1),
  stage('数字と値段',2,'백 원|천 원|오천 원|만 원|이만 원|삼천 원|가격표','만 원이에요.|두 개에 얼마예요?|이거 얼마예요?|할인돼요?',2),
  stage('色とサイズ',2,'빨간색|파란색|검은색|흰색|분홍색|사이즈|크다|작다','다른 색도 있어요?|좀 더 큰 거 있어요?|작은 것도 있어요?|파란색으로 주세요.',2),
  stage('買い物の会話',3,'카드|현금|영수증|선물|가격|가게',shopping,3),
  stage('コスメスライム戦',4,'화장품|립스틱|향수|가격표|사이즈|분홍색|영수증',shopping+'|입어 봐도 돼요?|신어 봐도 될까요?|두 개에 얼마예요?',5,true),
  ...areas.flatMap(a=>a.stages)
]
export function courseFor(i:number,first:boolean,previous?:Course):Course{
  if(i===0 && first) return {...airport,stage:i}
  const progress=typeof window!=='undefined'?load():null
  const current=route[i]
  const {count,lineCount}=current
  function sample(options:Prompt[],n:number){
    const draw=deck(options.map((_,index)=>String(index)))
    return Array.from({length:n},()=>options[Number(draw())])
  }
  // An immediate retry on the extension keeps the same quotas. Draw unseen
  // material first, then shuffle in only the repeats needed to fill the hand.
  const retry=i>=55&&previous?.stage===i?previous.items:null
  function select(options:Prompt[],n:number){
    return progress&&Object.keys(progress.keys).length?adaptive(options,n,progress):sample(options,n)
  }
  function draw(options:Prompt[],n:number){
    if(!retry)return select(options,n)
    const fresh=options.filter(p=>!retry.includes(p))
    if(fresh.length>=n)return select(fresh,n)
    const repeats=select(options.filter(p=>retry.includes(p)),n-fresh.length)
    return sample([...fresh,...repeats],n)
  }
  // One word and one expression from each stop, in independently shuffled order.
  const review=i>=15&&i%5===4?route.slice(i-4,i):null
  function pick(field:'words'|'lines',n:number){
    return review?sample(review.map(s=>draw(s[field],1)[0]),n):draw(current[field],n)
  }
  const items=[...pick('words',count-lineCount),...pick('lines',lineCount)]
  if(previous?.stage===i && previous.items[0]?.ko===items[0].ko){
    // Keep the word/sentence boundary and vary the first word even with identical draws.
    items.unshift(...items.splice(1,1))
  }
  return {stage:i,items,count,battle:true}
}
