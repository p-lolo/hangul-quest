# 再開メモ

最終更新 2026-12-22（日本時間） · [開発ルール](../AGENTS.md) → 本書 → [目標](VISION.md) → [計画](ROADMAP.md) → [作業表](BACKLOG.md)

**現在地**　main `9dc62e8` は 3-E。3都市15面、冒険・もくもくの乗車券、誤答一巡まで統合。直近の [main CI](https://github.com/p-lolo/hangul-quest/actions/runs/51043035491) 成功。開発基盤 OPS-01 は同じ起点の `docs/ai-development-foundation` で文書のみ整備。最新の統合状況は再開時に確認する。

| 進行中 | 確認した範囲 | 次の操作 |
| --- | --- | --- |
| [PR #37](https://github.com/p-lolo/hangul-quest/pull/37) · 3-F〜I · `feat/quest-3f-3i` | `a7bd7a7` で設定・書体・4曲・モーション・魔法を実装。[CI 成功](https://github.com/p-lolo/hangul-quest/actions/runs/51058352414)、単体55・E2E33。main 未統合 | 本人の試遊とレビュー待ち。全王冠後の最終ボス再戦など修正済みの重複実装を避ける |
| [Draft #10](https://github.com/p-lolo/hangul-quest/pull/10) · HQ-4 · `research/ankinize-api` | `2f0bb79` は SDK の静的調査。実接続・取り込み・Anki 連動復習は未実装 | read 専用権限、現在の上限・料金、実照合の許可が未確認。HQ-5・6 も保留 |

**次の開発依頼**　まず `git fetch origin main`、現ブランチと PR の先端・CI・統合を再照合。統合済みの行だけ更新し、[BACKLOG](BACKLOG.md) の Ready を再選定。現時点は **QA-01**（書込拒否時の継続と旧記録保持をブラウザで試験）→ **MT-01**（ESLint 9 警告の調査）。どちらも既存の委任範囲。#14〜17 は未採用。

**仕様の注意**　[初期調査](ankinize.md) の学習済みフラグ・Again は出力案。#10 の最小 JSON 例では後続検討。学習済みの定義とフィールドを確定するまで取込仕様に固定しない。日別履歴やキー別の長期分析も未実装。

**検証上の注意**　3-E の基準は単体53・E2E26。Windows 韓国語 IME の実機確認、#37 の単体 HTML 直接起動・保存、音の聴感は未確認。Pages とローカルファイルの保存を混同しない。本人の承認と手動マージを経て公開する。

**コードの入口**　Node 24、React 19、TypeScript、Vite 7、Tailwind CSS 4。画面は `src/main.tsx` と `Terminal.tsx`、入力は `hangul.ts`・`guided.ts`・`run.ts`・`session.ts`、冒険は `route.ts`・`Adventure.tsx`・`progress.ts`、練習設定は `questions.ts`・`study.ts`。[試験手順](QUALITY.md)
