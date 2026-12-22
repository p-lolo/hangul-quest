# 再開メモ

最終更新 2026-12-23（日本時間） · [開発ルール](../AGENTS.md) → 本書 → [目標](VISION.md) → [計画](ROADMAP.md) → [作業表](BACKLOG.md)

**基点**　main `4a88854` は [Encore #43](https://github.com/p-lolo/hangul-quest/pull/43) を統合。長期履歴、復元、7種のカットイン、音とロゴまで。[前回の検証](Encore.md) を参照。

**試遊対象**　`feat/adventure-score` の AS-01〜05。[指示書](Hangul-Quest-Adventure-Score.md) と [検証記録](Adventure-Score.md)。Atlas・Adventure で難易度を選び、GuideGame・ScorePanel で時計と表示を接続。adventureScore が採点、history・trends・Journal がベストと前回比を扱う。冒険の点数を learning・recommend や progress の判定に渡さない。既存の攻略と習熟は履歴 JSON の対象外。

**次の操作**　作業ブランチ名で PR を探し、最新 main、先端 SHA、CI、レビュー、統合と公開の有無を別々に照合。PO は [試遊手順](../README.md) で Normal と Hard の猶予、誤打時の手応え、再戦と前回比を確認。実機 IME、端末ごとの音量、長期定着、file 直接起動は未確認。統合後に BACKLOG、ROADMAP、CHANGELOG と本書を更新。次の独立した Ready は MT-01。

**保留**　[Draft #10](https://github.com/p-lolo/hangul-quest/pull/10) は HQ-4 の静的調査。権限・費用・照合許可は未確認。HQ-5・6 は後続。QA-02、混同方向 #15、#16・17 は提案。声は自然な韓国語で再配布可能な音源を確認できず見送り。
