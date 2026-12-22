export const ids = ['minji', 'jihun', 'seongho'] as const
export type Id = (typeof ids)[number]
export const people = {
  minji: {
    name: '민지',
    ja: 'ミンジ',
    place: '月あかりカフェ',
    sign: '달빛 다방',
    role: '日本語を学ぶカフェ店員',
    aim: 'ドリンクを注文して、趣味を話す',
    life: [
      '日本語の試験に向けて勉強中',
      '試験を受けてきたところ',
      '試験の結果が届いた',
      '日本語メニューに挑戦中',
      '絵入りメニューをお披露目',
    ],
    next: '試験の手応えを聞く',
    later: '日本語のメニューを一緒に考える',
    keepsake: '桜のしおり',
  },
  jihun: {
    name: '지훈',
    ja: 'ジフン',
    place: 'ライブハウス・波',
    sign: '파도 라이브',
    role: '日本の音楽に詳しいギタリスト',
    aim: '好きな音楽や楽器を話す',
    life: [
      '初ライブの選曲中',
      '初ライブの招待状を書いている',
      '初ライブを終えた',
      '次の曲を作っている',
      '新曲を録音した',
    ],
    next: '初ライブの予定を聞く',
    later: '新曲のイメージを伝える',
    keepsake: '星形のピック',
  },
  seongho: {
    name: '성호',
    ja: 'ソンホ',
    place: '路地裏チキン',
    sign: '골목 치킨',
    role: '常連を大切にする店主',
    aim: 'ビール2本とチキン1つを注文',
    life: [
      '新店舗の出店を計画中',
      '新しいソースを試作中',
      '新メニューができた',
      '新店舗の開店準備中',
      '新しい店がオープン',
    ],
    next: '新店舗の試作のことを聞く',
    later: '新しい店の看板を一緒に選ぶ',
    keepsake: 'ひよこのバッジ',
  },
}
export type Kind = 'hobby' | 'taste' | 'promise' | 'cheer'
export const labels = { hobby: '趣味', taste: '好み', promise: '約束', cheer: '応援' }
export type Fact = { kind: Kind; value: string; day: number }
export type Person = {
  start: number | null
  last: number | null
  visits: number
  interest: boolean
  completed: boolean
  stage: number
  result: boolean
  resultDay: number | null
  ideaDay: number | null
  bonds: number[]
  off: boolean
  facts: Fact[]
}
export const fresh = (): Person => ({
  start: null,
  last: null,
  visits: 0,
  interest: false,
  completed: false,
  stage: 0,
  result: false,
  resultDay: null,
  ideaDay: null,
  bonds: [],
  off: false,
  facts: [],
})
export const rank = (p: Person) =>
  !p.visits
    ? '初対面'
    : p.bonds.length >= 3 && p.interest && p.completed
      ? '友達'
      : p.bonds.length >= 2 && p.completed
        ? '常連'
        : '顔見知り'
export const next = (id: Id, p: Person) =>
  p.stage === 4
    ? '最近の出来事を聞く'
    : p.ideaDay !== null
      ? ['メニューの絵を見せてもらう', '新曲を聴いた感想を話す', '開店のお祝いを伝える'][ids.indexOf(id)]
      : p.result
        ? people[id].later
        : p.stage === 1 && id === 'jihun'
          ? 'ライブの感想を伝える'
          : people[id].next
export function jst(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10)
}
export const calendar = (day: number) => new Date(day * 86400000).toISOString().slice(0, 10)
export const today = () => Math.floor(Date.parse(jst()) / 86400000)
