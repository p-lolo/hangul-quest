import {toKeys} from './hangul.ts'
export {rows,jamo} from './hangul.ts'

export const fingers: Record<string,string> = {
  Q:'左手の小指',W:'左手の薬指',E:'左手の中指',T:'左手の人差し指',Y:'右手の人差し指',
  U:'右手の人差し指',I:'右手の中指',O:'右手の薬指',P:'右手の小指',
  Z:'左手の小指',X:'左手の薬指',C:'左手の中指',V:'左手の人差し指',B:'左手の人差し指',
  K:'右手の中指', J:'右手の人差し指', H:'右手の人差し指',
  N:'右手の人差し指', L:'右手の薬指', M:'右手の人差し指',
  F:'左手の人差し指', R:'左手の人差し指', S:'左手の薬指', A:'左手の小指',
  D:'左手の中指', G:'左手の人差し指'
}

// このコースでは字母1つにつき Shift なしの1打だけを使う。
export const stages = [
  {name:'母音の森', lesson:'ㅏㅓㅗㅜㅣㅡ', hint:'基本母音'},
  {name:'子音の丘', lesson:'ㄱㄴㅁㅇㅎ', hint:'基本子音'},
  {name:'音節の橋', lesson:'가나마아하', hint:'初声 ＋ 中声'},
  {name:'パッチム入門', lesson:'한', hint:'音節の下に子音を足そう'}
].map(stage=>({...stage, targets:[...stage.lesson].map(text=>({
  text, code:toKeys(text).toUpperCase()
}))}))

export function start(stage=0) {
  return {stage,queue:stages[stage].targets.map(t=>t.code),offset:0,temporary:false,
    missed:[] as string[],retry:false,wrong:false,hits:0,contrast:false}
}
export type State = ReturnType<typeof start>
export function advance(s:State) {
  return s.queue.length || s.stage+1 >= stages.length ? s : start(s.stage+1)
}
export function play(s:State, code:string):State {
  const [target,...rest] = s.queue
  if (!target || !/^Key[A-Z]$/.test(code)) return s
  const expected = target[s.offset]
  const pressed = code.slice(3)
  if (pressed !== expected) {
    const confused = (expected==='J' && pressed==='H') || (expected==='H' && pressed==='J')
    const missed = s.missed.includes(target) ? s.missed : [...s.missed,target]
    return {...s,missed,wrong:true,contrast:s.contrast || confused}
  }
  if (s.offset+1 < target.length) return {...s,offset:s.offset+1,wrong:false}
  const review = !rest.length && !s.retry && s.missed.length>0
  return {...s,queue:review ? [...s.missed] : rest,offset:0,temporary:false,
    hits:s.hits+1,wrong:false,retry:s.retry || review}
}
export function accept(e:Partial<Pick<KeyboardEvent,'isComposing'|'keyCode'|'repeat'|'ctrlKey'|'altKey'|'metaKey'|'shiftKey'>>,allowShift=false){
  return !(e.isComposing || e.keyCode===229 || e.repeat || e.ctrlKey || e.altKey || e.metaKey || (!allowShift && e.shiftKey))
}
