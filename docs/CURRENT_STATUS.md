# 再開メモ

## 2026-12-23　Resonance の再開点
RS-02 は #49 の a6f3c88 から分離した feat/resonance-school。共通基盤の同等差分を含む検証用。 #47・48・45 は main に統合済み。#49・50・51 には書き込まない。

[試遊と台帳](resonance/README.md) → [検証](resonance/QA.md)。次は本人による3音源の聴感確認と一括生成・保存・配布権の確認。公開音声0件、追加台詞3件とExpert未収録。RS-01と#49が統合された後でRS-02の基点を再照合し、共通分の重複を除いて台帳を再生成する。人間の承認までDraft。既存記録は下記の各作業時点のもの。

## 前回までの記録

最終更新 2026-12-23（日本時間） · [開発ルール](../AGENTS.md) → 本書 → [目標](VISION.md) → [計画](ROADMAP.md) → [作業表](BACKLOG.md)

**担当A・試遊中**　#48 の f184f70 から分離した feat/mastery-academy。AC-01〜04 の [指示書](academy/Mastery-Training.md)、[検証結果・再開手順](academy/STATUS.md)、[計算例](academy/MEASURES.md)。学校記録は quest.academy.v1 と quest.academy.records.v1。B の素材制作は並行作業で未接続。次に #47 → #48 の統合状態を確認し、学校PRの基点・実機IME・先端CIを再確認。本人の試遊・統合前に Done にしない。

**基点**　main 7afa35d で [Voyage #46](https://github.com/p-lolo/hangul-quest/pull/46) が統合済み。本人の前作評価を受けて生活・地方の続きを採用。[Dialogue #45](https://github.com/p-lolo/hangul-quest/pull/45) は別系統。作業ツリー、実行環境、データを混ぜない。

**現在**　[Chronicle 指示書](Hangul-Quest-Chronicle.md) に基づく CH-01〜05 は feat/chronicle で試遊・レビュー待ち。[Voyage II #47](https://github.com/p-lolo/hangul-quest/pull/47) の fcfcb99 が基点。[5周の検証記録](chronicle/STATUS.md)・[素材](chronicle/ASSETS.md)。成長は quest.chronicle.v1 に隔離。学習履歴の読み込みで EXP を補わない。

**依存先**　feat/voyage-2 の V2-01〜05。[指示書](Hangul-Quest-Voyage-II.md) → [制作・検証状況](voyage-2/STATUS.md) → [素材台帳](voyage-2/ASSETS.md)。20街・100面。progress.lines は経路順、route は保存順。必ず区別する。生活はコンビニ9→11〜14、地方は水原10→15〜19。lifeLessons・regionLessons が教材と日記。航路と星は攻略記録、得点は学習履歴、日付は別記録から復元。学習履歴 JSON は攻略や日付を移さない。

**次の操作**　先に #47 の統合状態を確認し、Chronicle の PR と最新 main の差分、先端 CI、本人のレビューを照合。[試遊手順](../README.md)に沿いチキン屋・大田の導入、ボスから日記、終点から再訪を確認。本人の試遊・手動統合後に 対応する V2・CH をそれぞれ Done に更新。実機 IME、スピーカーの聴感、長期間の学習効果は未評価。独立 Ready は MT-01。
