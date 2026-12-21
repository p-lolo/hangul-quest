# 読み取り検証

[公式API](https://ankinize.com/docs/api) で確認した範囲は Bearer、read 権限、GET /api/v1/decks、cards、notes、検索 q、limit 1〜100、cursor。短い結果や空配列でも nextCursor が null になるまで続く。429 は Retry-After を尊重。無料枠の日次・分次の具体値と現契約は実行前に確認する。

1. ローカルに read 専用キーを用意。既存の同期処理の認証情報は転記しない。送信先を https://ankinize.com/api/v1/ に固定し、リダイレクト禁止、GET限定、ログはステータスと件数のみ。
2. デッキを照合して対象を限定し、cards と notes を少数取得。カードIDとノートIDの型、表裏の重複、見出し・訳・HTML・音声タグ、学習状態、FSRS欠損を手元だけで確認。カードと語の単位を分ける。
3. 同一同期時点で Anki ブラウザの件数とサンプルを比較。-is:new、introduced:7、rated:7:1、prop:lapses>3、is:due、prop:ivl>=21、prop:d>0.7 を個別に試す。最後はdの単位・値域を確かめるまで閾値にしない。日付境界、停止カード、未学習の扱いも記録。
4. 件数上限とページ数上限を置き、cursor重複、401、403、429、通信断、形式変更時は中止。全件成功時だけ一時ファイルから置換。実APIで障害を意図的に起こさずモックで確認する。
5. 出力案は schemaVersion、同期時刻、語ID、表記、意味、学習済みフラグ、直近Again有無のみ。APIの実フィールド名は未確定。復習予定やAnki履歴への書き込みは禁止。
