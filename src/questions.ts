import {initials,vowels,finals,toKeys,jamo,shifted} from './hangul.ts'
import {categories,vocabulary} from './vocabulary.ts'

export const basic=Object.values(jamo).join('')
export const all=basic+Object.values(shifted).join('')
export const glyph=(key:string)=>shifted[key] ?? jamo[key.toUpperCase()]
export const targets=['母音','子音','字母混合','音節','パッチム','単語'] as const
export const counts=[10,30,50,100,0]
export const times=[0,1,3,5]
export const ranges=['基本','全範囲','カスタム'] as const
export type Settings={
  target:typeof targets[number], range:typeof ranges[number], selected:string,
  difficulty:number, category:string, count:number, minutes:number, hint:number
}
export const defaults:Settings={target:'母音',range:'基本',selected:'ㅓㅗ',
  difficulty:1,category:'全カテゴリ',count:10,minutes:0,hint:1}
export const presets:Record<string,Settings>={
  '基本母音10問':{...defaults,range:'カスタム',selected:'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'},
  '基本子音10問':{...defaults,target:'子音'},
  '全キー30問':{...defaults,target:'字母混合',range:'全範囲',count:30},
  'ランダム音節30問':{...defaults,target:'音節',count:30},
  '初級単語10問':{...defaults,target:'単語'},
  'エンドレス':{...defaults,target:'字母混合',count:0}
}
const storageKey='quest.practice.v1'
export function restore():Settings|null {
  try {
    const s=JSON.parse(localStorage.getItem(storageKey)??'null')
    if(s && targets.includes(s.target) && ranges.includes(s.range) &&
      typeof s.selected==='string' && s.selected.length<=all.length &&
      [...s.selected].every(c=>all.includes(c)) &&
      [1,2,3].includes(s.difficulty) && ['全カテゴリ',...categories].includes(s.category) &&
      counts.includes(s.count) && times.includes(s.minutes) && [1,2,3,4,5,6,7].includes(s.hint))
      return s
  } catch { /* 保存できないブラウザでも練習可能 */ }
  return null
}
export function save(settings:Settings){
  try {localStorage.setItem(storageKey,JSON.stringify(settings))} catch { /* 任意の保存 */ }
}

export function candidates(s:Settings){
  const {target,difficulty}=s
  if(target==='単語') return vocabulary.filter(w=>w.difficulty<=difficulty &&
    (s.category==='全カテゴリ'||w.category===s.category)).map(w=>w.ko)

  const range=s.range==='基本'?basic:s.range==='全範囲'?all:s.selected
  const allowed=(char:string)=>[...toKeys(char)].every(k=>range.includes(glyph(k)))
  if(target==='音節'||target==='パッチム'){
    const pool:string[]=[]
    const usable=(letters:string)=>[...letters].filter(c=>allowed(c) &&
      (difficulty===3 || toKeys(c).length===1) && (difficulty>=2 || basic.includes(c)))
    const middle=usable(vowels)
    const endings=target==='音節'?[' ']:usable(finals.slice(1))
    for(const i of usable(initials)) for(const v of middle) for(const f of endings)
      pool.push(String.fromCharCode(0xac00+(initials.indexOf(i)*21+vowels.indexOf(v))*28+finals.indexOf(f)))
    return pool
  }
  const chars=[...all].filter(c=>range.includes(c) &&
    (target==='字母混合'||(target==='母音'?vowels:initials).includes(c)))
  let pool=['']
  for(let i=0;i<difficulty;i++) pool=pool.flatMap(prefix=>chars.map(c=>prefix+c))
  return pool
}

// 一巡ごとに同じ配列を再利用。境界で直前と同じ問題を出さない。
export function deck(pool:string[],random=Math.random){
  const bag=pool.slice()
  if(!bag.length) throw new RangeError('出題範囲を広げてください')
  let index=bag.length
  let previous:string|undefined
  return ()=>{
    if(index===bag.length){
      for(let i=index-1;i>0;i--){
        const j=Math.floor(random()*(i+1))
        ;[bag[i],bag[j]]=[bag[j],bag[i]]
      }
      if(index>1 && bag[0]===previous) [bag[0],bag[1]]=[bag[1],bag[0]]
      index=0
    }
    previous=bag[index++]
    return previous
  }
}

export const courses=[
  ['基本母音','ㅏㅓㅗㅜㅡㅣ'],['広がる母音','ㅑㅕㅛㅠㅐㅔ'],
  ['基本子音','ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎ'],['激音','ㅋㅌㅊㅍ'],
  ['子音 ＋ 母音','가너도루미소하차코토파'],
  ['シフトと濃音','ㄲㄸㅃㅆㅉ'],['シフトと母音','ㅒㅖ'],['シフトで音節','까또뼈씨짜얘예'],
  ['複合母音','ㅘㅙㅚㅝㅞㅟㅢ'],['母音をつなぐ','과왜외워웨귀의'],
  ['基本パッチム','각간닫달밤밥옷강낮꽃밖끝앞좋갔엌'],
  ['複合パッチム','ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ'],['終声を重ねる','넋앉많읽삶밟곬핥읊싫값']
]
export function coursePool(index:number,cumulative=false){
  return [...new Set(courses.slice(cumulative?0:index,index+1).flatMap(([,text])=>[...text]))]
}
