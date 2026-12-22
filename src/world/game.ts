import { parseOrder } from './orders.ts'
import { people, type Id, type Fact, type Person } from './people.ts'
export type Line = [string, string]
export type Face = 'happy' | 'talk' | 'think' | 'spark'
export type Visit = {
  id: Id
  day: number
  returning: boolean
  goals: string[]
  done: boolean[]
  ask: string
  line: Line
  face: Face
  turn: number
  awaiting: string
  recall?: boolean
}
export type Reaction = {
  visit: Visit
  understood: boolean
  note: string
  candidate?: Fact
  interest: boolean
}
export function enter(id: Id, p: Person, day: number): Visit {
  const returning = p.start !== null && day > p.start
  if (returning) {
    const stage =
      p.ideaDay !== null && day > p.ideaDay
        ? 4
        : p.resultDay !== null && day > p.resultDay
          ? 3
          : Math.min(2, day - p.start!)
    p.stage = Math.max(p.stage, stage)
  }
  const goals = returning
    ? [
        id === 'minji' ? '試験のことを聞く' : id === 'jihun' ? 'ライブのことを聞く' : '新店舗のことを聞く',
        '気持ちを伝える',
        'また会う約束',
      ]
    : ['ドリンク', '趣味', '応援する']
  const v: Visit = {
    id,
    day,
    returning,
    goals,
    done: goals.map(() => false),
    ask: returning ? 'exam' : 'drink',
    face: 'talk',
    turn: 0,
    awaiting: '',
    line: ['어서 오세요! 뭐 드릴까요?', 'いらっしゃいませ！何になさいますか？'],
  }
  if (returning)
    v.line =
      p.stage === 3
        ? [
            '메뉴를 일본어로 쓰고 있어요. 도와주실래요?',
            'メニューを日本語で書いています。手伝ってくれますか？',
          ]
        : ['시험을 보고 왔어요!', '試験を受けてきました！']
  if (id === 'jihun') {
    Object.assign(
      v,
      returning
        ? {
            ask: p.stage === 1 ? 'show' : 'review',
            line:
              p.stage === 1
                ? ['내일 첫 공연이에요!', '明日が初ライブです！']
                : ['첫 공연이 끝났어요!', '初ライブが終わりました！'],
          }
        : {
            ask: 'music',
            goals: ['音楽', '楽器', '応援する'],
            line: ['어서 오세요! 어떤 음악을 좋아하세요?', 'ようこそ！どんな音楽が好きですか？'],
          },
    )
  }
  if (id === 'seongho') {
    Object.assign(
      v,
      returning
        ? { ask: 'shop', line: ['새 가게에서 쓸 소스를 만들었어요.', '新しい店で使うソースを作ったんです。'] }
        : {
            ask: 'order',
            goals: ['ビール2本', 'チキン1つ', '味の好み'],
            line: ['어서 오세요! 뭐 드릴까요?', 'いらっしゃいませ！何になさいますか？'],
          },
    )
  }
  if (returning && p.stage === 3) {
    v.ask = 'future'
    v.goals = ['次の夢を聞く', 'アイデアを伝える', 'また会う約束']
    v.line =
      id === 'minji'
        ? ['메뉴에 그림도 넣고 싶어요.', 'メニューに絵も入れたいです。']
        : id === 'jihun'
          ? ['새 곡을 쓰고 있어요!', '新曲を書いています！']
          : ['새 간판을 고르고 있어요.', '新しい看板を選んでいます。']
  }
  if (returning && p.stage === 2 && id === 'seongho')
    v.line = ['새 소스가 완성됐어요!', '新しいソースが完成しました！']
  if (returning && p.stage === 4) {
    v.goals = ['近況を聞く', 'ひとこと伝える', 'また会う約束']
    v.ask = 'news'
    const later = day > p.ideaDay! + 1
    const story: Record<Id, Line> = {
      minji: ['그림 메뉴가 나왔어요!', '絵入りのメニューができました！'],
      jihun: ['봄 노래를 녹음했어요!', '春の歌を録音しました！'],
      seongho: ['새 가게에 불을 켰어요!', '新しい店に明かりが灯りました！'],
    }
    v.line = later
      ? day % 2
        ? ['오늘은 쉬는 날이에요.', '今日はお休みなんです。']
        : ['오늘은 좋은 일이 있었어요!', '今日はいいことがありました！']
      : story[id]
  }
  if (!returning && p.last === day && p.visits && id !== 'jihun')
    v.line = ['또 오셨네요! 오늘은 뭐 드릴까요?', 'また来てくれましたね！今日は何になさいますか？']
  const fact = (kind: string) => !p.off && p.facts.find((f) => f.kind === kind)
  const hobby = fact('hobby') || fact('taste')
  if (returning && p.last !== day) {
    const plan = fact('promise')
    const promise = plan && day === plan.day + 1
    v.recall = !!hobby && (p.visits === 1 || day - hobby.day >= 7)
    const prefix = promise ? '약속대로 오셨네요! ' : '다시 만나서 반가워요! '
    const ja = promise ? '約束どおり来てくれましたね！ ' : 'また会えてうれしいです！ '
    v.line = [
      prefix + (v.recall && hobby ? '요즘도 ' + hobby.value + ' 좋아하세요? ' : '') + v.line[0],
      ja + (v.recall && hobby ? '今も「' + hobby.value + '」が好きですか？ ' : '') + v.line[1],
    ]
  }
  return v
}
export const clean = (s: string) => s.normalize('NFC').replace(/[\s.!?,。！？~…]+/gu, '')
const echo = (word: string) => word + ((word.charCodeAt(word.length - 1) - 44032) % 28 ? '이요?' : '요?')
export function react(current: Visit, p: Person, input: string): Reaction {
  const v = structuredClone(current),
    { id, day, returning } = v
  const t = clean(input),
    out: Reaction = { visit: v, understood: true, note: '', interest: false }
  v.turn++
  function say(ko: string, ja: string, face: Face = 'happy') {
    v.line = [ko, ja]
    v.face = face
    return out
  }
  function miss(ko: string, ja: string) {
    out.understood = false
    return say(ko, ja, 'think')
  }
  function save(kind: Fact['kind'], value: string) {
    if (!p.off && !p.facts.some((f) => f.kind === kind && f.value === value))
      out.candidate = { kind, value, day }
  }
  const mark = (index: number) => {
    v.done[index] = true
  }
  const cheers = /^(시험)?(힘내세요|응원해요|파이팅|화이팅|잘볼거예요|잘할수있어요)$/.test(t)
  if (/^(다시|천천히|한번더|뭐라고|잘모르겠)/.test(t)) return miss(...v.line)
  if (v.recall && /^(네|예|그럼요|아니요|아니에요|좋아해요|네좋아해요|이제안해요|이제안좋아해요)$/.test(t)) {
    v.recall = false
    if (/^(아니|이제)/.test(t)) {
      out.note = '「覚えていること」で訂正・削除できます。'
      return say('그렇군요! 요즘은 뭘 좋아하세요?', 'そうなんですね！最近は何が好きですか？')
    }
    return say(
      '역시 그렇군요! ' +
        (id === 'minji'
          ? '저도 시험 이야기가 있어요.'
          : id === 'jihun'
            ? '제 공연 소식도 있어요.'
            : '새 메뉴 이야기도 있어요.'),
      'やっぱり！ ' +
        (id === 'minji'
          ? '私も試験の話があります。'
          : id === 'jihun'
            ? 'ライブのお知らせもあります。'
            : '新メニューの話もあります。'),
    )
  }
  v.recall = false
  if (
    /^(안녕하세요|반가워요|안녕하십니까|처음뵙겠습니다|(?:제이름은|저는)[가-힣]{1,7}(?:입니다|이에요|예요))$/.test(
      t,
    ) &&
    !/취미|음악|기타|피아노|클라리넷|드럼/.test(t)
  )
    return say(
      returning
        ? '또 오셨네요! 반가워요.'
        : '반가워요! 저는 ' + people[id].name + (id === 'jihun' ? '이에요.' : '예요.'),
      returning ? 'また会えてうれしいです！' : 'はじめまして。' + people[id].ja + 'です。',
    )
  if (/^(내일|다음에|또)(또|다시)?(올게요|봐요|만나요|갈게요)$/.test(t)) {
    save('promise', t.startsWith('내일') ? '내일 또 만나요' : '다음에 또 만나요')
    if (returning) mark(2)
    v.ask = 'chat'
    return say('좋아요. 그때 또 봐요!', 'いいですね。その時また会いましょう！', 'spark')
  }
  if (v.ask === 'news' && /^(요즘|오늘|근황|어떻게|잘지).*(어때요|냈어요|내세요|있어요|뭐해요)$/.test(t)) {
    mark(0)
    out.interest = true
    v.ask = 'feeling'
    const update: Record<Id, Line[]> = {
      minji: [
        ['첫 손님이 메뉴를 보고 웃었어요!', '最初のお客さんがメニューを見て笑ってくれました！'],
        ['일본어로 편지를 썼어요.', '日本語で手紙を書きました。'],
      ],
      jihun: [
        ['첫 곡을 동생에게 들려줬어요.', '最初の曲をきょうだいに聴かせました。'],
        ['길에서 노래했는데 아이들이 춤을 췄어요.', '路上で歌ったら子供たちが踊ってくれました。'],
      ],
      seongho: [
        ['첫 손님은 우리 엄마였어요!', '最初のお客さんはうちの母でした！'],
        ['옆집이랑 같이 도시락을 만들었어요.', 'お隣と一緒にお弁当を作りました。'],
      ],
    }
    return say(...update[id][(day - p.ideaDay! - 1) % 2])
  }
  if (
    returning &&
    p.stage === 3 &&
    /^(다음|앞으로|새로운)?(꿈|계획)(은|이)?(뭐예요|뭐에요|있어요|어때요)$/.test(t)
  ) {
    mark(0)
    out.interest = true
    v.ask = 'idea'
    return id === 'minji'
      ? say(
          '그림 메뉴를 만들고 싶어요. 어떤 색이 좋아요?',
          '絵入りメニューを作りたいです。何色がいいですか？',
        )
      : id === 'jihun'
        ? say('봄을 노래하고 싶어요. 봄은 무슨 색일까요?', '春を歌いたいんです。春って何色でしょう？')
        : say(
            '멀리서도 보이는 간판이 꿈이에요. 무슨 색이 좋을까요?',
            '遠くからも見える看板が夢です。何色がいいでしょう？',
          )
  }
  if (
    v.ask === 'idea' &&
    /^(빨간색|파란색|하늘색|노란색|분홍색|초록색|보라색|흰색|검은색)(이좋아요|이요|은어때요)?$/.test(t)
  ) {
    mark(1)
    v.ask = 'promise'
    return say(
      t.split(/이|은/)[0] + '! 내일도 같이 골라 주실래요?',
      'その色、いいですね！明日も一緒に選んでくれますか？',
      'spark',
    )
  }
  if (id === 'seongho') {
    const order = parseOrder(t, v.done, v.awaiting)
    if (order && !returning) {
      v.done = order.done
      v.awaiting = order.pending
      out.note = order.note
      out.understood = order.recognized
      if (order.error === 'menu')
        return miss('죄송해요. 지금은 병맥주만 있어요.', 'すみません。今は瓶ビールしかありません。')
      if (order.error === 'cancel') {
        v.ask = 'order'
        return say('네, 뺐어요. 더 필요한 건 없으세요?', 'はい、取り消しました。他に必要なものはありますか？')
      }
      if (order.pending) {
        if (t === '맥주주세요' || t === '치킨주세요') out.understood = true
        v.ask = order.pending === '맥주' ? 'quantity' : 'chicken'
        return v.ask === 'quantity'
          ? say('맥주는 몇 병 드릴까요?', 'ビールは何本にしますか？', 'think')
          : say('치킨은 몇 마리 드릴까요?', 'チキンは何羽にしますか？', 'think')
      }
      if (!v.done[0]) {
        v.ask = 'beer'
        return say('치킨 하나요. 마실 건요?', 'チキン1つですね。お飲み物は？')
      }
      if (!v.done[1]) {
        v.ask = 'chicken'
        return say('맥주 두 병이요. 안주는요?', 'ビール2本ですね。おつまみは？')
      }
      v.ask = 'taste'
      return say(
        '맥주 두 병에 치킨 하나! 어떤 맛이 좋아요?',
        'ビール2本とチキン1つ！どんな味が好きですか？',
        'spark',
      )
    }
    if (
      returning &&
      p.stage <= 2 &&
      /^(새)?(가게|메뉴|소스|신메뉴|새로운메뉴).*(어때|어떻게|됐|있|나왔|만들|예요)/.test(t)
    ) {
      out.interest = true
      mark(0)
      v.ask = p.stage === 1 ? 'sweet' : 'feeling'
      if (p.stage === 2)
        return say(
          '꿀마늘 치킨이 첫 메뉴예요! 어때요?',
          '最初のメニューははちみつガーリックチキンです！どうですか？',
          'spark',
        )
      return say(
        '꿀하고 마늘을 섞었어요. 좀 더 달게 할까요?',
        'はちみつとニンニクを混ぜました。もう少し甘くしましょうか？',
      )
    }
    if (v.ask === 'sweet' && /^(네|아니요|네더달게해주세요|지금이좋아요|좋아요|조금만요)$/.test(t)) {
      mark(1)
      v.ask = 'promise'
      return say(
        /아니요|지금/.test(t)
          ? '그럼 이대로 할게요. 내일 또 오세요!'
          : '조금 더 달게 할게요. 내일 또 오세요!',
        /아니요|지금/.test(t) ? 'ではこのままにします。また明日！' : 'もう少し甘くします。また明日！',
      )
    }
    const taste = t.match(
      /^(?:저는)?(매운맛|매운거|간장|양념|후라이드|달콤한맛|달게|순한맛|달콤한거|마늘|꿀)(?:이|을|가|로)?(?:좋아요|좋아해요|주세요|해주세요|해요|이요|요)?$/,
    )?.[1]
    if (taste && returning && p.stage >= 3) {
      save('taste', taste)
      return say('다음에 꼭 만들어 볼게요!', '今度ぜひ作ってみますね！')
    }
    if (taste) {
      mark(returning ? 1 : 2)
      save('taste', taste)
      v.ask = 'promise'
      return returning
        ? say(
            '좋아요! 내일 새 소스를 맛보러 오세요.',
            'いいですね！明日、新しいソースを試しに来てください。',
            'spark',
          )
        : say(
            '저도 좋아해요! 새 가게 메뉴도 같이 골라 주실래요?',
            '私も好きです！新しい店のメニューも一緒に選んでくれますか？',
          )
    }
  }
  if (id === 'jihun') {
    if (
      returning &&
      p.stage <= 2 &&
      /^(첫)?(공연|라이브|콘서트).*(어땠|어떻게|언제|잘|어때|몇시|어디)/.test(t)
    ) {
      mark(0)
      out.interest = true
      v.ask = p.stage === 1 ? 'invite' : 'feeling'
      return p.stage === 1
        ? say(
            (!p.off && p.facts.some((f) => f.kind === 'cheer') ? '응원 덕분에 용기가 났어요! ' : '') +
              '내일 일곱 시예요. 앞자리를 비워 둘게요. 오실래요?',
            (!p.off && p.facts.some((f) => f.kind === 'cheer') ? '応援のおかげで勇気が出ました！ ' : '') +
              '明日7時です。最前列を空けておきます。来ませんか？',
            'spark',
          )
        : say(
            '첫 곡에서 줄이 끊어졌어요! 그래도 끝까지 쳤어요. 어땠어요?',
            '1曲目で弦が切れたんです！でも最後まで弾きました。どうでした？',
          )
    }
    if (v.ask === 'invite' && /^(네|좋아요|갈게요|꼭갈게요|가고싶어요|미안해요|못가요)$/.test(t)) {
      mark(1)
      v.ask = 'promise'
      return say('다음에 녹음도 들려드릴게요!', '次に録音も聴かせますね！')
    }
    if (cheers && returning)
      return say('덕분에 계속 연주할 수 있어요!', 'おかげで弾き続けられます！', 'spark')
    if (cheers) {
      if (!returning) mark(2)
      out.interest = true
      save('cheer', '공연 응원')
      v.ask = 'promise'
      return say('고마워요! 내일 표를 드릴까요?', 'ありがとう！明日チケットを渡しましょうか？', 'spark')
    }
    if (
      !returning &&
      /^(저는)?(악기(는|를)?)?(안해요|못쳐요|못해요|없어요|안쳐요)$/.test(t) &&
      v.ask === 'instrument'
    ) {
      mark(1)
      v.ask = 'cheer'
      return say(
        '듣는 것도 좋죠! 첫 무대라 좀 떨려요.',
        '聴くのもいいですよね！初ステージで少し緊張しています。',
        'think',
      )
    }
    const music = t.match(
      /^(?:저는)?(재즈|록|락|팝|케이팝|제이팝|일본음악|클래식|힙합|발라드|한국음악|기타|피아노|클라리넷|바이올린|드럼|베이스)(?:가|이|을|를)?(?:좋아요|좋아해요|좋아합니다|쳐요|배워요|연주해요|들어요|이요|요|입니다)?$/,
    )?.[1]
    if (music && returning) {
      save(/기타|피아노|클라리넷|바이올린|드럼|베이스/.test(music) ? 'hobby' : 'taste', music)
      return say(echo(music) + ' 다음 곡에 잘 어울리겠어요!', music + 'ですか？次の曲にぴったりですね！')
    }
    if (music) {
      const instrument = /기타|피아노|클라리넷|바이올린|드럼|베이스/.test(music)
      if (!returning) mark(instrument ? 1 : 0)
      save(instrument ? 'hobby' : 'taste', music)
      v.ask = v.done[0] && v.done[1] ? 'cheer' : instrument ? 'music' : 'instrument'
      if (v.ask === 'cheer')
        return say(
          '첫 무대라 떨려요. 잘할 수 있을까요?',
          '初めてのステージで緊張します。うまくできるかな？',
          'think',
        )
      return instrument
        ? say(music + ' 소리 좋죠! 좋아하는 음악은요?', music + 'の音、いいですよね！好きな音楽は？')
        : say(
            echo(music) + ' 저는 일본 록을 자주 들어요. 악기는요?',
            music + 'ですか？僕は日本のロックをよく聴きます。楽器は？',
          )
    }
    if (
      !returning &&
      v.ask === 'music' &&
      /^(저는)?[가-힣]{1,12}(을|를)(좋아해요|즐겨들어요|좋아합니다)$/.test(t)
    ) {
      mark(0)
      v.ask = 'instrument'
      return say('한번 들어 볼게요! 악기도 연주하세요?', '聴いてみますね！楽器も演奏しますか？')
    }
  }
  if (id === 'minji') {
    if (/^(일본어)?시험(은|이|을)?(어땠|어떻게|봤|결과|끝났|잘|합격).*(요|까)$/.test(t)) {
      if (p.stage > 2)
        return say(
          '합격했어요! 덕분에 일본어에 자신이 생겼어요.',
          '合格しました！おかげで日本語に自信がつきました。',
        )
      out.interest = true
      if (!returning) return say('아직 안 봤어요. 내일이에요!', 'まだ受けていません。明日なんです！', 'think')
      mark(0)
      v.ask = 'congrats'
      const cheer = p.facts.some((f) => f.kind === 'cheer') && !p.off
      return say(
        '합격했어요! ' + (cheer ? '응원해 주셔서 힘이 났어요.' : '물어봐 주셔서 고마워요.'),
        '合格しました！ ' + (cheer ? '応援してくれたおかげで力が出ました。' : '聞いてくれてありがとう。'),
        'spark',
      )
    }
    if (cheers && returning)
      return say('고마워요! 계속 공부할게요.', 'ありがとう！勉強を続けますね。', 'spark')
    if (cheers) {
      out.interest = true
      save('cheer', '시험 응원')
      if (!returning) mark(2)
      v.ask = 'promise'
      return say(
        '힘이 나요! 내일 시험이 끝나면 또 오실래요?',
        '元気が出ます！明日、試験が終わったらまた来てくれますか？',
        'spark',
      )
    }
    if (!returning && v.ask === 'cheer' && /^(네|그럼요|물론이죠|네응원할게요)$/.test(t)) {
      mark(2)
      out.interest = true
      save('cheer', '시험 응원')
      v.ask = 'promise'
      return say('고마워요! 내일 또 봐요.', 'ありがとう！また明日。', 'spark')
    }
    if (
      /^(아이스|따뜻한|뜨거운|차가운)?(아메리카노|커피|라테|라떼|카페라떼|차|녹차|홍차|우유|주스|물|카푸치노)(를|을)?(한잔|하나|1잔)?(주세요|이요|요|부탁해요|마실게요|마시고싶어요)?$/.test(
        t,
      )
    ) {
      if (returning) return say('네! 오늘도 맛있게 만들어 드릴게요.', 'はい！今日もおいしく作りますね。')
      mark(0)
      v.ask = 'hobby'
      return say(
        '네! 저는 일본어를 배워요. 취미가 뭐예요?',
        'はい！私は日本語を勉強しています。趣味は何ですか？',
      )
    }
    const hobby = t.match(
      /^(?:저는|제)?(?:취미는|취미가)?(클라리넷|기타|피아노|드로잉|여행|영화|음악|요리|사진|수영|그림|게임|운동|산책|등산|축구|야구|댄스|노래|뜨개질|드럼|바이올린|독서|테니스|배드민턴|춤)(?:을|를)?(?:연주|불기|부는것|연주하는것|치기|듣기|보기|치는거|부는거|하는것)?(?:해요|쳐요|불어요|좋아해요|좋아합니다|이에요|예요|이요|합니다|입니다|요)?$/,
    )?.[1]
    if (hobby) {
      save('hobby', hobby)
      if (!returning) mark(1)
      if (returning) return say(echo(hobby) + ' 멋진 취미네요!', hobby + 'ですか？素敵な趣味ですね！')
      if (/클라리넷예요$/.test(t)) out.note = 'パッチムのある 클라리넷 には 이에요 が自然です。'
      v.ask = 'cheer'
      if (hobby === '클라리넷')
        return say(
          '클라리넷이요? 그 소리 참 좋아해요. 내일 일본어 시험도 응원해 주실래요?',
          'クラリネットですか？あの音が大好きです。明日の日本語の試験、応援してくれますか？',
          'spark',
        )
      return say(
        echo(hobby) + ' 멋져요! 저는 내일 일본어 시험이 있어요.',
        hobby + 'ですか？素敵ですね！私は明日、日本語の試験なんです。',
        'spark',
      )
    }
    if (!returning && /^(제)?취미(는|가)([가-힣]{1,14}(이에요|예요|입니다)|없어요)$/.test(t)) {
      mark(1)
      v.ask = 'cheer'
      return say(
        '그렇군요. 저는 내일 일본어 시험이라서 떨려요.',
        'そうなんですね。私は明日、日本語の試験で緊張しています。',
        'think',
      )
    }
  }
  if (
    returning &&
    ['congrats', 'feeling'].includes(v.ask) &&
    /^(축하해요|축하드려요|잘했어요|수고했어요|고생하셨어요|좋아요|멋져요|정말좋았어요)$/.test(t)
  ) {
    mark(1)
    v.ask = 'promise'
    out.interest = true
    return say('고마워요! 다음에 또 만날까요?', 'ありがとう！次もまた会いませんか？', 'spark')
  }
  if (v.ask === 'promise' && /^(네|좋아요|그럼요)$/.test(t)) {
    if (returning) mark(2)
    save('promise', '또 만나요')
    v.ask = 'chat'
    return say('기다릴게요!', '待っていますね！')
  }
  if (/^(오늘|오늘하루|하루|요즘)(은|는|가)?(어땠어요|어때요|뭐했어요|기분이어때요)$/.test(t)) {
    const smallTalk: Record<Id, Line> = {
      minji: [
        '오늘은 커피에 고양이를 그렸어요. 오늘 하루는 어땠어요?',
        '今日はコーヒーに猫を描きました。どんな一日でしたか？',
      ],
      jihun: [
        '기타 줄을 바꿨어요. 오늘은 뭐 하셨어요?',
        'ギターの弦を張り替えました。今日は何をしましたか？',
      ],
      seongho: [
        '오늘은 아버지랑 시장에 갔어요. 오늘 하루는 어땠어요?',
        '今日は父と市場へ行きました。どんな一日でしたか？',
      ],
    }
    return say(...smallTalk[id])
  }
  if (/^(오늘은?)?(좋았어요|재미있었어요|행복했어요|즐거웠어요|공부했어요|산책했어요|쉬었어요)$/.test(t))
    return say('좋은 하루였네요. 저도 기뻐요!', 'いい一日でしたね。私もうれしいです！', 'spark')
  if (/^(오늘은?)?(피곤해요|힘들었어요|힘들어요|바빴어요|일했어요|슬퍼요)$/.test(t))
    return say(
      '고생 많으셨어요. 여기서 좀 쉬세요.',
      'お疲れさまでした。ここで少し休んでくださいね。',
      'think',
    )
  if (/^(감사합니다|고마워요|안녕히계세요)$/.test(t)) return say('좋은 하루 보내세요!', 'よい一日を！')
  if (/^(아니요|괜찮아요|다음에요)$/.test(t) && v.ask === 'promise') {
    v.ask = 'chat'
    return say('괜찮아요. 편할 때 오세요!', '大丈夫です。都合のいい時に来てくださいね。')
  }
  return miss('잘 못 들었어요. 다시 말씀해 주실래요?', 'よく聞き取れませんでした。もう一度お願いできますか？')
}
export function advance(person: Person, out: Reaction) {
  const { visit: v } = out
  if (!out.understood) return
  if (!v.done.some(Boolean)) return
  if (person.start === null) person.start = v.day
  if (person.last !== v.day) {
    person.last = v.day
    person.visits++
  }
  person.interest ||= out.interest
  person.completed ||= v.done.every(Boolean)
  // One new bond per chapter. Revisiting a script or refreshing can't advance it.
  const chapter = v.returning ? person.stage : 0
  if ((v.done.every(Boolean) || (out.interest && v.done[0])) && !person.bonds.includes(chapter))
    person.bonds.push(chapter)
  if (v.returning && v.done[0] && !person.result && (v.id === 'minji' || person.stage === 2)) {
    person.result = true
    person.resultDay = v.day
  }
  if (chapter === 3 && v.done[0] && v.done[1]) person.ideaDay ??= v.day
}
