# Ankinize 読み取り調査（#4）

## 根拠と確認範囲

[Web API 文書](https://ankinize.com/docs/api) は調査環境から取得できなかった。代わりに [公式 SDK 2.0.0](https://www.npmjs.com/package/@ankinize/sdk/v/2.0.0) の配布物を静的に調査した。README、dist/gen/types.gen.d.ts の Note・Card・List*Data・ApiError、dist/gen/sdk.gen.js、dist/search.d.ts を参照。SDK はゲームに追加していない。契約・認証・実データ・サーバーの挙動は未検証。

- SDK は https://ankinize.com が既定。API キーによる HTTP Bearer 認証。従来の調査記録では read 権限あり。現行の発行画面と read 単独での利用可否は再確認が必要。読み取り専用にできなければ接続を見送る。
- 全プランで分単位、Free はさらに日単位の上限あり。料金、具体的な回数、リセット時刻、利用中のプランは未確認。課金を前提にしない。
- GET /api/v1/decks は q で名前を検索。対象デッキと子デッキの範囲を確認する。
- GET /api/v1/notes は id（数値）、guid、notetypeId、fields（文字列キーと文字列値）など。ノートタイプごとにフィールドのキーを確認する。SDK は camelCase のキーを説明しており、front/back 固定や配列順を仮定しない。
- GET /api/v1/cards は数値の id、noteId、deckId、テンプレート番号 ord。type（0 新規、1 学習、2 復習、3 再学習）、queue、interval（復習カードで日数）、lapses 等は任意。ID は安全な整数か検証。Card 型に個別の difficulty、stability、retrievability はない。統計の難易度分布（%）や安定度（日）をカード値に転用しない。
- notes と cards は q で絞り、limit は 1〜100（既定50）。初回は cursor なし。同じ条件で nextCursor を文字列のまま次の cursor に渡し、null でのみ終了。短いページ・空配列でも継続。検索は最大1000文字・50項。旧来の deckId 等を一覧のクエリに使うと SDK 文書では422。ノート検索では一枚のカードが条件全体を満たす必要がある。
- ApiError は error.code と error.message、任意の correlationId。検索不正は 400 invalid_input。401/403 は停止し権限を手元で確認。429 は Retry-After 秒を尊重し回数を制限、日次上限なら次回へ。ログは状態と件数だけ。

## 検索と意味

7条件とも SDK の q の仕様に該当。以下は [Anki 公式検索マニュアル](https://github.com/ankitects/anki-manual/blob/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/searching.md) に基づく期待値。Ankinize での一致件数、日付境界、停止・埋め込みカードの扱いは未確認。

| q | 期待値と注意点 |
| --- | --- |
| `-is:new` | 新規以外。学習中も含み、習得済みを保証しない |
| `introduced:7` | 過去7日間に初めて回答。追加日とは異なる |
| `rated:7:1` | 過去7日間に一度でも Again。直近の評価だけではない |
| `prop:lapses>3` | 学習後の失念が4回以上 |
| `is:due` | 現在学習待ちの復習・学習カード |
| `prop:ivl>=21` | 間隔が21日以上 |
| `prop:d>0.7` | Anki の正規化された難易度で 70% 超。FSRS 未設定時は欠損を想定 |

[Anki の検索実装](https://github.com/ankitects/anki/blob/fd8bcb46cefe2f8178b28b181c06e73e36d994ec/rslib/src/search/sqlwriter.rs) の PropertyKind::Difficulty は検索値を d × 9 + 1 に変換する。無次元の 0〜1 が内部値 1〜10 に対応し、0.7 は 7.3 相当。正答率ではない。Ankinize が同じ尺度で比較するか未確認なので出題条件に採用しない。

## ゲーム用 JSON 案

学習経験のある対象方向のカードに絞ってから書き出す。初版は固定の一語一訳。以下は架空の抜粋で、API の完全なレスポンスではない。korean と japanese は例示用のフィールドキー。

```json
{"notes":[{"id":11,"fields":{"korean":"<b>구름</b>[sound:demo.mp3]","japanese":"雲"}}],"cards":[{"id":21,"noteId":11,"ord":0,"type":2},{"id":22,"noteId":11,"ord":1,"type":0}]}
```

対象方向を ord 0 としたときの出力例。

```json
{"schemaVersion":1,"exportedAt":"2026-01-01T00:00:00Z","source":"ankinize","words":[{"wordId":"w-01","ko":"구름","ja":"雲"}]}
```

1. 同期ツール側だけで noteId によって結合し、方向はノートタイプごとに指定。反対方向の未学習カードを別の単語として数えない。対象カードが複数なら一枚でも条件を満たすノートを一度採用。欠損を false や 0 と推定しない。
2. 外部読込もスクリプト実行もしないパーサーでプレーンテキスト化。script/style、音声参照を除外し、空白整理と NFC を適用。空欄・未対応の文字・複数候補は保留し件数を報告。ゲームはテキストとして描画する。
3. 正規化後の同じ表記と訳をまとめる。同じ綴りでも訳が違えば分ける。wordId はローカル対応表の不透明な安定ID。noteId と cardIds は対応表にだけ保持し、再出力で履歴を維持する。
4. 拡張は #6 で必要になった時点で isRecentlyIntroduced、recentlyFailed と観測日時を検討。isLearned は定義確定後。lapses、interval、FSRS 値は方向・単位・欠損を保持できるカード別の情報とし、単純平均しない。

## 次の検証とデータ保護

- 本人の別途許可後にローカル .env.local の専用 read キーのみ使用。既存の認証情報は転記しない。送信先は https://ankinize.com/api/v1/ の GET に限定、リダイレクト禁止。ブラウザ・CI から接続しない。復習予定や履歴に書き込まない。
- 対象を q で絞り、デッキとノートタイプをキャッシュし、カード単位の追加取得を避ける。ゲーム起動ごとの同期はしない。最初は少量で同一同期時点の Anki ブラウザと検索別件数・表裏・日付境界を照合し、匿名集計だけ記録する。
- ページ・件数に上限を設定。カーソル反復、途中失敗、形式変更、意図しない空出力なら旧版を保持。private/ の一時ファイルで全件・重複・バージョンを検証し、バックアップ後に同一ファイルシステムで置換。障害試験はモックのみ。
- 照合が完了するまで #4 は開いたままとし、#5 の実データ利用へ進まない。
