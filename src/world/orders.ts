// A closed menu and explicit quantities. Never infer the remaining item.
export function parseOrder(text: string, previous: boolean[], awaiting: string) {
  const done = previous.slice()
  let pending = '',
    note = '',
    recognized = false
  let rest = text
    .replace(/^(아니요|아니|그럼|저기요)/, '')
    .replace(/(부탁드립니다|주세요|주세여|줘요|줘|이요|요|입니다|부탁해요|할게요)$/, '')
  rest = rest.replace(/만$/, '')
  if (/(취소|빼|말고|아니|필요없|안먹|싫|안주|없어)/.test(rest)) {
    if (/^(맥주|치킨)(는|은|를|을)?(취소|빼|빼고|말고|아니고|필요없어|안먹어)(할게|해|고)?$/.test(rest)) {
      done[rest.startsWith('맥주') ? 0 : 1] = false
      return { done, pending, note, recognized: true, error: 'cancel' }
    }
    const change = rest.split(/말고|아니고/)
    if (change.length !== 2 || !change[1]) return
    if (change[0].includes('맥주')) done[0] = false
    if (change[0].includes('치킨')) done[1] = false
    rest = change[1]
    if (!/맥주|치킨|소주/.test(rest)) rest = (change[0].match(/맥주|치킨/)?.[0] || awaiting) + rest
  }
  if (/소주|와인|생맥주/.test(rest)) return { done, pending, note, recognized: false, error: 'menu' }
  if (!/맥주|치킨/.test(rest) && awaiting) rest = awaiting + rest
  const seen = new Set<string>()
  while (rest) {
    const part = rest.match(/^(맥주|치킨)(?:를|을|는|은)?(하나|한|둘|두|세|세개|[0-9]+)?(병|개|마리|잔)?/)
    if (!part || seen.has(part[1])) return
    const [, item, n, unit] = part
    seen.add(item)
    const beer = item === '맥주'
    const index = beer ? 0 : 1
    if (!n || unit === '잔' || (beer ? !/^(두|둘|2)$/.test(n) : !/^(하나|한|1)$/.test(n))) {
      if (unit === '잔') note = '잔 はグラスです。瓶なら 병 を使います。'
      pending ||= item
      done[index] = false
    } else {
      done[index] = true
      recognized = true
      if (beer && (!unit || unit !== '병' || n === '둘')) note = '瓶のビール2本は「두 병」と数えます。'
      if (!beer && ((unit && !/개|마리/.test(unit)) || (n === '한' && !unit)))
        note = 'チキン1羽なら「한 마리」が自然です。'
    }
    rest = rest.slice(part[0].length).replace(/^(하고|에|랑|이랑|과|와|그리고)/, '')
  }
  if (!seen.size) return
  if (!note && /줘$/.test(text)) note = '店主には「주세요」で丁寧に頼めます。'
  return { done, pending, note, recognized, error: '' }
}
