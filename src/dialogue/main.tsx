import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { calendar, ids, type Id, labels, next, people, rank } from '../world/people'
import { Scene } from './Scene'
import { levels, hints } from './hints'
import type { View } from './protocol'
import './theme.css'

const errors: Record<string, string> = {
  storage: '保存できません。変更は反映されていません。空き容量や権限を確認してください。',
  key: 'AI接続は未設定です。',
  '401': 'キーまたは権限を確認してください。',
  '429': '混み合っています。少し待ってください。',
  timeout: '返事が届きませんでした。料金の予約を保留中です。',
  invalid: '返事の形式を確認できませんでした。',
  budget: '残り予算または台帳を確認してください。',
  price: '料金が不明なモデルです。',
  network: '通信が中断されました。',
  stale: '別のタブで記録が変わりました。',
  session: '接続の期限が切れました。',
  request: '入力を確認してください。',
  busy: '前の返事を待っています。',
}
type Attempt = { text: string; level: number; inserted: boolean; ok: boolean; note: string }
type Screen = 'street' | 'visit' | 'review'
const money = (n: number) => '$' + (n / 1e9).toFixed(5)
function Game() {
  const [view, setView] = useState<View>(),
    [screen, screenTo] = useState<Screen>('street')
  const [text, type] = useState(''),
    [level, select] = useState(0),
    [used, setUsed] = useState(0)
  const [word, setWord] = useState(''),
    [inserted, setInserted] = useState(false),
    [translation, translate] = useState(true)
  const [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [history, record] = useState<Attempt[]>([])
  const draft = useRef(new Map<string, string>())
  const [received, setReceived] = useState('')
  const [simulated, setSimulated] = useState(false)
  const [failed, setFailed] = useState('')
  const [fault, simulate] = useState(''),
    [panel, open] = useState(''),
    [edit, change] = useState('')
  const input = useRef<HTMLInputElement>(null),
    composing = useRef(false),
    pending = useRef(false),
    dialog = useRef<HTMLDialogElement>(null)
  const v = view?.visit,
    id = v?.id || 'minji',
    who = people[id],
    p = view?.world[id]
  const row = hints[v?.ask || 'chat']
  const tip = (note: string) =>
    note.startsWith('「')
      ? '記憶'
      : note.includes('パッチム') || note.includes('数え')
        ? '文法'
        : note.includes('丁寧')
          ? '丁寧さ'
          : '自然さ'
  const budget = view?.budget
  const last = history.at(-1)
  function reset() {
    composing.current = false
    select(0)
    setWord('')
    setUsed(0)
    setInserted(false)
  }
  function focus() {
    requestAnimationFrame(() => input.current?.focus())
  }
  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (pending.current) return
    if (v && screen === 'visit') draft.current.set(view!.live + id, text)
    pending.current = true
    setSimulated(!!extra.fault)
    wait(true)
    warn('')
    setFailed(action)
    try {
      const res = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Quest': view?.token || '' },
        body: JSON.stringify({ action, id, revision: view?.revision, ...extra }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.budget) setView((old) => old && { ...old, budget: data.budget })
        warn(data.error)
        return
      }
      setView(data)
      if (action === 'accept' && view?.candidate) setReceived(labels[view.candidate.kind] + 'を覚えました')
      else if (action !== 'dismiss') setReceived('')
      if (action === 'speak') {
        record((h) => [...h, { text, level: used, inserted, ok: data.understood, note: data.note }])
        draft.current.delete(data.live + id)
        type('')
        reset()
      }
      if (['hello', 'mode', 'erase', 'tomorrow', 'enter'].includes(action)) {
        screenTo(action === 'enter' ? 'visit' : 'street')
        record([])
        reset()
        open('')
        if (action === 'erase') draft.current.clear()
        type(action === 'enter' ? draft.current.get(data.live + data.visit.id) || '' : '')
      }
      if (['toggle', 'forget', 'correct'].includes(action)) {
        record([])
        change('')
        reset()
      }
      if (action === 'mode') simulate('')
      focus()
    } catch {
      warn('network')
    } finally {
      pending.current = false
      wait(false)
    }
  }
  useEffect(() => {
    void act('hello')
  }, [])
  useEffect(() => {
    if (panel) dialog.current?.showModal()
    else dialog.current?.close()
  }, [panel])
  function speak() {
    if (!text.trim() || composing.current || busy || !v) return
    void act('speak', {
      text,
      turn: v.turn,
      confirm: view?.live,
      fault,
      example: used === 5 && text.replace(/[.!?\s]/g, '') === row[4].replace(/[.!?\s]/g, ''),
    })
    simulate('')
  }
  function insert() {
    const field = input.current
    if (!field || composing.current) return
    const start = field.selectionStart ?? text.length,
      end = field.selectionEnd ?? start,
      part = word.split(':')[0]
    const value = text.slice(0, start) + part + text.slice(end)
    if (value.length > 160) return
    type(value)
    setInserted(true)
    setWord('')
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + part.length, start + part.length)
    })
  }
  const nextLine: Record<Id, string> = {
    minji: '시험은 어땠어요?',
    jihun: p?.stage ? '공연은 어땠어요?' : '공연은 언제예요?',
    seongho: '새 가게는 어때요?',
  }
  const notice = error && (
    <div role="alert">
      {simulated
        ? '障害の再現（' + error + '）です。外部送信・課金はありません。'
        : errors[error] || errors.network}
      {['session', 'stale'].includes(error) || !view ? (
        <button onClick={() => act('hello')}>再接続</button>
      ) : (
        <>
          {failed === 'speak' && screen === 'visit' && (
            <>
              <button onClick={speak}>{view.live ? '再送信する（課金の可能性あり）' : '再試行'}</button>
              {view.live ? (
                <button onClick={() => act('mode')}>体験版に戻る</button>
              ) : (
                <button onClick={() => warn('')}>閉じる</button>
              )}
            </>
          )}
          {failed !== 'speak' && <button onClick={() => warn('')}>了解</button>}
        </>
      )}
    </div>
  )
  if (!view) return <main>{notice || '路地を歩いています…'}</main>
  const completed = v?.done.every(Boolean)
  const candidate = view.candidate
  const remember = candidate && (
    <div className="offer">
      <span>
        「{candidate.value}」を{labels[candidate.kind]}として覚えてもいい？
      </span>
      <button onClick={() => act('accept')}>覚えてね</button>
      <button onClick={() => act('dismiss')}>今回はいい</button>
    </div>
  )
  return (
    <main>
      <header>
        <button
          className="brand"
          disabled={busy}
          onClick={() => {
            if (screen === 'visit') draft.current.set(view.live + id, text)
            screenTo('street')
            warn('')
          }}
        >
          <span lang="ko">한글</span> Quest <small>DIALOGUE</small>
        </button>
        <nav>
          <span>{calendar(view.day).slice(5).replace('-', ' / ')}　JST</span>
          <button disabled={busy} onClick={() => open('mode')}>
            {view.live ? 'AI接続' : '体験版'}　⚙
          </button>
          {!view.live && screen === 'street' && <button onClick={() => act('tomorrow')}>翌日へ ▸</button>}
        </nav>
      </header>
      {!view.saved && <aside role="alert">記録を保存できません。今回の変更は再起動すると失われます。</aside>}
      {budget && budget.monthCost >= budget.limit * 0.8 && (
        <aside role="alert">今月の予算の80%以上を使用・予約しています。</aside>
      )}
      {!panel && notice}
      {screen === 'street' && (
        <>
          <div className="title">
            <div className="hero" />
            <div>
              <small>✦　서울　 ·　 SEOUL　 ✦</small>
              <h1>ソウルの寄り道</h1>
              <p>今日は誰に会いに行く？</p>
            </div>
            <div className="guide" />
          </div>
          <div className="street">
            {ids.map((key, i) => {
              const npc = people[key],
                person = view.world[key],
                again = person.start !== null && person.start < view.day
              return (
                <button key={key} className="shop" onClick={() => act('enter', { id: key })}>
                  <Scene id={key} face={again ? 'happy' : 'talk'} />
                  <div className="sign">
                    <small>
                      0{i + 1}　{npc.sign}
                    </small>
                    <h2>{npc.place}</h2>
                    <strong lang="ko">{npc.name}</strong>　{npc.ja}
                    <span className="rank">♥ {rank(person)}</span>
                    <p>{again ? next(key, person) : npc.aim}</p>
                    <b>{again ? 'また会いに行く' : 'お店に入る'}　▸</b>
                  </div>
                </button>
              )
            })}
          </div>
          <footer>
            {view.live
              ? 'AI接続中 · 送信ごとに料金が発生します'
              : '体験版 · 端末内だけで遊べます　／　「翌日へ」で再会を試せます'}
          </footer>
        </>
      )}
      {screen === 'visit' && v && p && (
        <>
          {view.live && (
            <aside className="live">
              AI接続 · 発言と必要な文脈を送ります。<button onClick={() => open('memory')}>記憶を確認</button>{' '}
              <button onClick={() => act('mode')}>体験版へ</button>
            </aside>
          )}
          <div className="bar">
            <button
              disabled={busy}
              onClick={() => {
                if (screen === 'visit') draft.current.set(view.live + id, text)
                screenTo('street')
                warn('')
              }}
            >
              ‹ 路地へ
            </button>
            <h2>{who.place}</h2>
            <button onClick={() => open('memory')}>覚えていること · {p.off ? 'OFF' : p.facts.length}</button>
          </div>
          <section className="encounter">
            <Scene id={id} face={v.face} />
            <div className="bubble" aria-live="polite">
              <div>
                <strong lang="ko">{who.name}</strong>　{who.ja}　<span>♥ {rank(p)}</span>
                <button aria-pressed={translation} onClick={() => translate(!translation)}>
                  訳 {translation ? 'ON' : 'OFF'}
                </button>
              </div>
              <h2 lang="ko">{busy ? '…' : v.line[0]}</h2>
              {translation && <p>{v.line[1]}</p>}
            </div>
          </section>
          <section className="goals">
            <b>✦ 今日の目的</b>
            {v.goals.map((g, i) => (
              <span key={g} className={v.done[i] ? 'done' : ''}>
                {v.done[i] ? '✓' : '◇'} {g}
              </span>
            ))}
            <button className={completed ? 'gold' : ''} disabled={busy} onClick={() => screenTo('review')}>
              {completed ? 'できた！ 振り返る' : '今日はここまで'} ▸
            </button>
          </section>
          {remember}
          <section className="console">
            {last && (
              <div className="last">
                <small role="status">{received}</small>
                <span>
                  {last.ok ? '✓ 伝わった' : 'もう一度'}　{last.text}
                </span>{' '}
                {last.note && (
                  <em>
                    {tip(last.note)} · {last.note}
                  </em>
                )}
              </div>
            )}
            <div className="answer">
              <div className="hero" />
              <input
                ref={input}
                aria-label="韓国語の返事"
                autoComplete="off"
                readOnly={busy}
                lang="ko"
                maxLength={160}
                value={text}
                placeholder={completed ? 'もう少し話してみよう' : '韓国語で返事を書こう'}
                onChange={(e) => type(e.target.value)}
                onCompositionStart={() => (composing.current = true)}
                onCompositionEnd={() => (composing.current = false)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    e.ctrlKey &&
                    !e.nativeEvent.isComposing &&
                    e.keyCode !== 229 &&
                    !e.repeat
                  )
                    speak()
                }}
              />
              <button className="gold" disabled={!text.trim() || busy} onClick={speak}>
                {view.live ? 'AIに送る' : '話す'} ▸
              </button>
            </div>
            <div className="hints">
              <div className="guide" />
              ヒント{' '}
              {levels.map((l, i) => (
                <button
                  key={l}
                  aria-pressed={level === i}
                  onClick={() => {
                    select(i)
                    setUsed(Math.max(i, used))
                    setWord('')
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
            {view.live && level === 2 && view.hint && <small>AIの候補　{view.hint}</small>}
            <div className="help">
              {level === 0 ? (
                last && !last.ok ? (
                  '違う言い方を試すか、「単語」で手がかりを探そう。'
                ) : completed ? (
                  'ここからは自由に。今日の出来事を聞いてみよう。'
                ) : (
                  'Enter は変換確定　·　Ctrl ＋ Enter で送信'
                )
              ) : level !== 2 ? (
                row[level - 1]
              ) : (
                <>
                  {row[1].split(' ').map((w) => (
                    <button lang="ko" key={w} aria-pressed={word === w} onClick={() => setWord(w)}>
                      {w.split(':')[0]}
                    </button>
                  ))}
                  {word ? (
                    <span>
                      {word.split(':')[1]} <button onClick={insert}>挿入 ＋</button>
                    </span>
                  ) : (
                    <span>選んで意味を見る</span>
                  )}
                </>
              )}
            </div>
          </section>
        </>
      )}
      {screen === 'review' && v && p && (
        <section className="review">
          <div className="guide" />
          <small>
            {who.place}　／　{who.ja}　♥ {rank(p)}
          </small>
          <h1>今日できたこと</h1>
          <p>{v.goals.filter((_, i) => v.done[i]).join('　·　') || 'お店に立ち寄りました'}</p>
          {remember}
          {history.map((h, i) => (
            <div className="line" key={i}>
              <span lang="ko">{h.text}</span>
              <small>
                {h.ok ? '伝わった' : '聞き直し'}　{levels[h.level]}
                {h.inserted ? ' ＋ 挿入' : h.level ? 'を見た' : ''}
              </small>
              {h.note && (
                <em>
                  {tip(h.note)} · {h.note}
                </em>
              )}
            </div>
          ))}
          {p.ideaDay !== null && <div className="souvenir">✦　二人の思い出　{who.keepsake}　✦</div>}
          <h3>次に会ったら　{next(id, p)}</h3>
          <p>
            {who.life[p.stage === 1 && p.result ? 2 : p.stage]}
            {!p.off && p.facts.some((f) => f.kind === 'promise' && f.day === v.day)
              ? '　·　また会う約束をしました'
              : ''}
          </p>
          <div className="postcard">
            次回の一文　
            <span lang="ko">
              {p.ideaDay !== null ? '요즘은 어때요?' : p.result ? '다음 꿈은 뭐예요?' : nextLine[id]}
            </span>
          </div>
          <button
            onClick={() => {
              screenTo('visit')
              focus()
            }}
          >
            もう少し話す
          </button>{' '}
          <button
            className="gold"
            disabled={busy}
            onClick={() => {
              screenTo('street')
              warn('')
            }}
          >
            路地に戻る ▸
          </button>
        </section>
      )}
      <dialog ref={dialog} onCancel={() => open('')}>
        <button className="close" onClick={() => open('')}>
          閉じる ×
        </button>
        {panel === 'memory' && p && (
          <>
            <h2>{who.ja}の記憶</h2>
            <p>
              {who.role} · {who.life[p.stage === 1 && p.result ? 2 : p.stage]}
            </p>
            <p>
              {p.visits}日話しました　♥ {rank(p)}　・　一緒に過ごした節目 {p.bonds.length}
            </p>
            <p>次の話題　{next(id, p)}</p>
            <button onClick={() => act('toggle')}>記憶を{p.off ? 'ON' : 'OFF'}にする</button>
            <p>OFF中は覚えたことを使いません。変更すると話題を最初に戻します。</p>
            {!p.facts.length && <p>まだ覚えていることはありません。</p>}
            {p.facts.map((f) => (
              <div key={f.kind} className="fact">
                {labels[f.kind]} · {f.value}
                <button onClick={() => change(f.kind)}>訂正</button>
                <button onClick={() => act('forget', { kind: f.kind })}>削除</button>
                {edit === f.kind && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      act('correct', { kind: f.kind, value: new FormData(e.currentTarget).get('value') })
                    }}
                  >
                    <input
                      name="value"
                      aria-label="訂正内容"
                      pattern="[가-힣 ]+"
                      maxLength={18}
                      required
                      defaultValue={f.value}
                    />
                    <button>変更を保存</button>
                  </form>
                )}
              </div>
            ))}
          </>
        )}
        {panel === 'mode' && (
          <>
            <h2>会話の設定</h2>
            <p>
              {view.model}　{view.available ? '接続準備済み' : 'AI接続は未設定'}
            </p>
            {budget && (
              <p>
                {budget.month} · 日本時間　今月 {money(budget.monthCost)} / {money(budget.limit)}
                <br />
                今日 {money(budget.dayCost)}　保留 {budget.pending}件
              </p>
            )}
            {budget?.breakdown.map((b) => (
              <p key={b.model}>
                会話 · {b.model}　{b.requests}件　{money(b.cost)}
                <br />
                入力 {b.input}（うちキャッシュ {b.cached}）／出力 {b.output} トークン
              </p>
            ))}
            <p>アプリ内の推定額です。特典残高や実際の請求額とは異なります。</p>
            {view.live ? (
              <button onClick={() => act('mode')}>体験版に戻る</button>
            ) : (
              <>
                <p>
                  AI接続では今の発言、相手の直前の一言、プロフィール、この話題に関係する承認済みの記憶、場面と難度をOpenAIに送信します。履歴は保存しない設定ですが、安全対策で保持される場合があります。個人情報は入力しないでください。
                </p>
                <button disabled={!view.available} onClick={() => act('mode', { live: true, consent: true })}>
                  送信内容と料金を確認してAI接続を始める
                </button>
                <p>体験版の動作確認 · 外部送信や課金はありません</p>
                <label>
                  次の1回だけ障害を再現　
                  <select value={fault} onChange={(e) => simulate(e.target.value)}>
                    <option value="">なし</option>
                    {['key', '401', '429', 'timeout', 'invalid', 'budget', 'price', 'network'].map((n) => (
                      <option key={n} value={n}>
                        {n} {errors[n]}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <p>
              <button onClick={() => open('erase')}>このモードの全記録を消去…</button>
            </p>
          </>
        )}
        {panel === 'erase' && (
          <>
            <h2>3人の記録を消しますか？</h2>
            <p>記憶・親密度・物語を元に戻せません。費用の記録は残ります。</p>
            <button onClick={() => act('erase')}>全消去する</button>
          </>
        )}
        {panel && notice}
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Game />)
