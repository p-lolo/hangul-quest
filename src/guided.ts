import {toKeys,decompose,vowels,finals,initials} from './hangul.ts'
import {deck,glyph} from './questions.ts'
import {accept} from './lesson.ts'

export type Prompt={ko:string,ja:string,id:string,category:string}
export type Course={items:Prompt[],count:number,battle?:boolean,review?:boolean,stage?:number,reasons?:string[],pool?:Prompt[]}

export function split(text:string){
  let code=''
  const words=text.normalize().split(' ').map((word,i)=>{
    const parts=[...(i?' ':'')+word].map(char=>{
      const start=code.length
      const keys=char===' '?' ':/[.,?!]/.test(char)?'':toKeys(char)
      code+=keys
      return {char,keys,start,end:code.length}
    })
    return parts
  })
  return {code,words,ends:new Set(words.flat().filter(p=>p.keys.trim()).map(p=>p.end))}
}

// 現在の音節について打ち終わった部分を組み立てる。
export function partial(char:string,length:number){
  if(!length || char===' ') return ''
  const {initial,vowel,final}=decompose(char)
  if(length===1) return initial
  const middle=toKeys(vowel)
  const v=length===2 && middle.length===2 ? glyph(middle[0]) : vowel
  const tail=length-1-middle.length
  const f=tail<=0?' ':tail===1?glyph(toKeys(final)[0]):final
  return String.fromCharCode(0xac00+588*initials.indexOf(initial)+28*vowels.indexOf(v)+finals.indexOf(f))
}

export function physical(e:KeyboardEvent){
  if(!accept(e,true)) return ''
  if(e.code==='Space' && !e.shiftKey) return ' '
  if(!/^Key[A-Z]$/.test(e.code)) return ''
  const letter=e.code.slice(3)
  return e.shiftKey?letter:letter.toLowerCase()
}

export class Guided {
  course:Course
  current:Prompt
  line:ReturnType<typeof split>
  private draw:()=>Prompt
  index=0
  hits=0
  failedPositions=0
  usedHint=false
  combo=0
  best=0
  completed=0
  lastWord=''
  perfect=0
  wrong=false
  flawed=false
  paused=false
  done=false
  total:number
  missed=new Map<Prompt,Set<number>>()
  constructor(course:Course){
    this.course=course
    const getIndex=deck(course.items.map((_,i)=>String(i)))
    this.draw=()=>course.items[course.battle||course.reasons?this.completed:Number(getIndex())]
    this.current=this.draw()
    this.line=split(this.current.ko)
    this.total=course.battle?course.items.reduce((n,p)=>n+split(p.ko).code.length,0):0
  }
  get part(){
    return this.line.words.flat().find(p=>this.index>=p.start && this.index<p.end)
  }
  get hp(){return this.total-this.hits}
  get expected(){return this.line.code[this.index]}
  press(key:string){
    if(!key || this.done || this.paused) return
    if(!this.wrong && key!==this.expected) this.failedPositions++
    this.wrong=key!==this.expected
    if(this.wrong){
      this.combo=0
      this.flawed=true
      const positions=this.missed.get(this.current)??new Set<number>()
      this.missed.set(this.current,positions.add(this.index))
      return 'miss'
    }
    this.hits++
    this.best=Math.max(this.best,++this.combo)
    if(++this.index<this.line.code.length) return this.line.ends.has(this.index)?'star':'spark'
    this.lastWord=this.current.ko
    this.completed++
    if(!this.flawed) this.perfect++
    if(this.completed===this.course.count){
      this.done=true
      return 'finish'
    }
    this.flawed=false
    this.index=0
    this.current=this.draw()
    this.line=split(this.current.ko)
    return 'strike'
  }
}
