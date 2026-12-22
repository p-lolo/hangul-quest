export const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
export const vowels = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
export const finals = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'

export const rows = ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
const letters = 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ'
export const jamo = Object.fromEntries([...rows.join('')].map((k,i)=>[k,letters[i]]))
export const shifted:Record<string,string>={Q:'ㅃ',W:'ㅉ',E:'ㄸ',R:'ㄲ',T:'ㅆ',O:'ㅒ',P:'ㅖ'}
const keys: Record<string,string> = {
  ...Object.fromEntries(Object.entries(jamo).map(([key,char])=>[char,key.toLowerCase()])),
  ...Object.fromEntries(Object.entries(shifted).map(([key,char])=>[char,key])),
  ㅘ:'hk', ㅙ:'ho', ㅚ:'hl', ㅝ:'nj', ㅞ:'np', ㅟ:'nl', ㅢ:'ml',
  ㄳ:'rt', ㄵ:'sw', ㄶ:'sg', ㄺ:'fr', ㄻ:'fa', ㄼ:'fq', ㄽ:'ft',
  ㄾ:'fx', ㄿ:'fv', ㅀ:'fg', ㅄ:'qt'
}

// Unicode の現代ハングルは初声・中声・終声（なしを含む）の順に並ぶ。
export function decompose(input:string) {
  const char = input.normalize('NFC')
  const index = char.charCodeAt(0) - 0xac00
  if (char.length !== 1 || index < 0 || index >= 11172) {
    throw new RangeError('現代ハングルの音節を1文字指定してください')
  }
  return {
    initial: initials[Math.floor(index / 588)],
    vowel: vowels[Math.floor(index / 28) % 21],
    final: index % 28 ? finals[index % 28] : '',
    open: String.fromCharCode(0xac00 + index - index % 28)
  }
}

export function toKeys(input:string) {
  return [...input.normalize('NFC')].map(char=>{
    if (keys[char]) return keys[char]
    const {initial,vowel,final} = decompose(char)
    return keys[initial] + keys[vowel] + (final ? keys[final] : '')
  }).join('')
}
