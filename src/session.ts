import type {Word} from './words.ts'

export function begin(words:Word[]) {
  return {queue:words, missed:[] as Word[], remaining:[] as Word[],
    review:false, correct:null as boolean|null}
}
export type Session = ReturnType<typeof begin>

export function answer(s:Session, value:string, composing:boolean):Session {
  const word=s.queue[0]
  if(!word || composing || s.correct!==null || !value.trim()) return s
  const correct=value.trim().normalize('NFC')===word.ko.normalize('NFC')
  if(correct) return {...s,correct}
  return s.review
    ? {...s,correct,remaining:[...s.remaining,word]}
    : {...s,correct,missed:[...s.missed,word]}
}

export function proceed(s:Session):Session {
  if(s.correct===null) return s
  const queue=s.queue.slice(1)
  if(!queue.length && !s.review && s.missed.length) {
    return {...s,queue:s.missed,review:true,correct:null}
  }
  return {...s,queue,correct:null}
}
