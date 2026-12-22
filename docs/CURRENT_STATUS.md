# 再開メモ

最終更新 2026-12-23（日本時間） · [開発ルール](../AGENTS.md) → 本書 → [目標](VISION.md) → [計画](ROADMAP.md) → [作業表](BACKLOG.md)

**基点**　main `6dedcef` は [Adventure Score #44](https://github.com/p-lolo/hangul-quest/pull/44) を統合。難易度と学習評価の分離は維持。[Dialogue #45](https://github.com/p-lolo/hangul-quest/pull/45) は別系統で未統合。作業ツリー、実行環境、データを混ぜない。

**試遊対象**　`feat/voyage` の VY-01〜06。[指示書](Hangul-Quest-Voyage.md) → [制作・検証状況](voyage/STATUS.md) → [素材台帳](voyage/ASSETS.md)。明洞を起点に観光6街、生活と遠征各1街。progress の lines が経路、route と voyageLessons が問題、Passport と passport が絵・日付・履歴、voyageScore が曲を扱う。学習履歴 JSON は攻略や日付を移さない。

**次の操作**　作業ブランチの PR、main、先端 CI とレビューを再確認。[試遊手順](../README.md)で本人が明洞から3方向への復帰、初回の押印、音量と旅行文を確認。原画の厳密な切り抜きが必要なら元PNGと照合する。実機 IME と音響、学習の長期効果は未評価。統合後に VY の状態を更新。生活・地方の次の街は評価待ち。独立 Ready は MT-01。

**保留**　[Draft #10](https://github.com/p-lolo/hangul-quest/pull/10) は HQ-4 の静的調査。権限・費用・照合許可は未確認。HQ-5・6 は後続。QA-02、混同方向 #15、#16・17 は提案。声は自然な韓国語で再配布可能な音源を確認できず見送り。
