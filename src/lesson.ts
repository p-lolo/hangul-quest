export const rows = ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
const letters = 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ'
export const jamo = Object.fromEntries([...rows.join('')].map((k,i)=>[k, letters[i]]))
const lesson = [...'KJHNLM']
export const fingers: Record<string,string> = {
  K:'右手の中指', J:'右手の人差し指', H:'右手の人差し指',
  N:'右手の人差し指', L:'右手の薬指', M:'右手の人差し指'
}
export function start(){
  return {queue:[...lesson], missed:[] as string[], retry:false, wrong:false, hits:0}
}
export type State = ReturnType<typeof start>
export function play(s:State, code:string){
  if (!s.queue.length || !/^Key[A-Z]$/.test(code)) return s
  const [target,...rest] = s.queue
  if(code !== 'Key'+target){
    const missed = s.missed.includes(target) ? s.missed : [...s.missed,target]
    return {...s,missed,wrong:true}
  }
  const review = !rest.length && !s.retry && s.missed.length>0
  return {...s,queue:review ? [...s.missed] : rest, retry:s.retry||review,
    hits:s.hits+1,wrong:false}
}
export function accept(e:Partial<Pick<KeyboardEvent,'isComposing'|'keyCode'|'repeat'|'ctrlKey'|'altKey'|'metaKey'|'shiftKey'>>){
  return !(e.isComposing || e.keyCode===229 || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)
}
