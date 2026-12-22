# 再開メモ

最終更新 2026-12-22（日本時間） · [開発ルール](../AGENTS.md) → 本書 → [目標](VISION.md) → [計画](ROADMAP.md) → [作業表](BACKLOG.md)

**現在地**　main `3a1b1f0` は 3-F〜I [#37](https://github.com/p-lolo/hangul-quest/pull/37) と開発基盤 [#38](https://github.com/p-lolo/hangul-quest/pull/38) を統合。Casting は別ブランチ。Pages への反映は別途確認する。

**レビュー中**　[PR #42](https://github.com/p-lolo/hangul-quest/pull/42) · `feat/quest-casting` · HQ-39〜41、QA-01・03。想起、夜の3都市と魔法、文字集計、任意の10問を実装。初回後に5周改善。ローカルで check（単体73件）と Chromium 42件成功。旧版からの切替、支援の混入、狭い画面、Shift案内、出力ピーク、保存拒否を再確認。CI は PR 先端で再照合する。

**試遊後の修正**　3-2（2552×1313、最後が 만 원이에요.）で余白と最終正答の残留を再現し、結果欄を上にまとめた。冒険は今回の星と新しい行き先を演出し、もくもくは静かな結果カードを表示。復習から戻っても再演しない。

**次の操作**　本人が初回1-1を「思い出す」で試遊し、文字の見やすさ、支援時刻、音量、勝利から次の面・復習への進みやすさを確認。Windows の実 IME、スピーカーの聴感、file 直接起動、長期定着は未確認。単体版は外部通信を遮断して HTML だけを返す Chromium で完走と再読込を確認。統合後に状態と変更履歴を更新する。次の継続開発は独立した Ready の MT-01。QA-02 は提案。

**保留**　[Draft #10](https://github.com/p-lolo/hangul-quest/pull/10) の HQ-4 は SDK の静的調査。読取権限、料金上限、照合許可は未確認。HQ-5・6 は後続。日別記録 #14、キー混同方向 #15、#16・17 は未採用。D08・D09 は今回の [決定](DECISIONS.md)。

**入口**　Node 24、React 19、TypeScript、Vite 7。入力と支援は guided・GuideGame・Practice・useTutor。計測と提案は learning・recommend・Reflection。地図と戦闘は Atlas・Airport・Book・Spell。星と王冠は progress。[試験手順](QUALITY.md) と [試遊方法](../README.md)。
