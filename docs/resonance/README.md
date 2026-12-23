# Resonance の音源と再開手順

2026-12-23。本人向け検証段階。仕様は [開発指示書](../Hangul-Quest-Resonance.md)、検証は [試遊記録](QA.md)。外部API、鍵、音声複製は使用しない。

## 試し方

Node 24 で npm ci → npm run check → npm run preview。/hangul-quest/ で起動。新規は消音。設定の「個人試聴用の音声を読み込む」で本人の開発用ZIPか、展開したreferences直下の3ファイルをまとめて選ぶ。音声のSHA-256を照合後、タブ内のBlobとして扱う。別のZIP、再圧縮で未対応の形式になった場合は元の3音源を選ぶ。外部送信・永続保存なし。取り外し・再読込で音源を破棄。

- 設定で全消音を解除し、教材・主人公・先生を選ぶ。通常の出題は該当音源がある場合だけ発音ボタンまたは F8。変換中、入力欄、キー長押しは対象外。自習は出題時の再生を初期値とし、冒険は任意。正解再生は採点後も正答が残る練習のみ。瞬時に次へ進む問題には持ち越さない。未収録の通常教材は無音で続けられる。
- 学校版の魔法学校 → 共鳴の聖堂でも選択可。最初の3問は教材・主人公・先生の試聴。Normalは訳、Hardは音のみ、Easyは全文を見る練習。再聴、低速、初声、答えの順に支援。発話終了後に半角英数で入力。空白はSpace、句読点不要。例として 꾸 は Shift+R → N。画面のShiftは1回限り。会話収録待ちのExpertは無効。完答時に quest.listening.v1 のみ更新し最新500件を保持。視聴支援と誤打を分け、打鍵時間は最初の入力から計測、再生中と直後の待ち時間は除外。Mastery、昇級、報酬、EXPに加算しない。
- 隔離試遊版はビルド後 node scripts/standalone.mjs Resonance → node scripts/resonance-preview.mjs。親フォルダの末尾 -Trial.html のみを本人試遊に使う。既存セーブを読み書きせず再読込で練習も消える。Web用distに置かない。試遊HTMLにも音源を埋め込まない。

## 権利の確認と保留

2026-12-23 に [Microsoft サービス規約](https://www.microsoft.com/servicesagreement)、[Edge Read Aloud](https://www.microsoft.com/edge/features/read-aloud)、[Microsoft Product Terms](https://www.microsoft.com/licensing/terms/product/MicrosoftAzure/all) を照会したが、本環境では本文取得不可。Edgeによる事前一括生成、保存、公衆配信、ダウンロード再配布はいずれも未確認。Azure有料枠・クライアント実装のライセンスから推認しない。話者は推定の試聴条件に固定。キャラクターも元の収録経路・再配布許諾が不明。本人が提供した基準3本の端末内比較に限定。公開用音声は全役合計0本。権利確認後も自動公開しない。

|用途|基準・条件|進捗|
|---|---|---|
|教材|ko-KR-SunHiNeural、速度−5%、高さ+0Hz、音量+0%、比較環境 edge-tts 7.4.2|個人試聴1文、24kHz mono 48kbps、2.808秒、約−15.5 LUFS。再生ゲインだけ−6dB|
|主人公|戦闘開始、30コンボ奥義、勝利|開始の基準1本、3.9秒、約−22.2 LUFS。後二者は字幕・発火条件のみ|
|先生|入室歓迎、誤打を含む完答後の励まし|歓迎の基準1本、4.4秒、約−23.5 LUFS。＋5 dB処理済み。励ましは字幕・発火条件のみ|
|トッケビ・ボス|既存SE|対象外|

台詞の原文と訳は src/resonance/lines.ts。配布承認後のキャラ差し込みは released.ts の role に対応。既存参照クリップそのものは配布禁止。聖堂では全問を教材音量で再生。

## 固定教材だけで生成を再開する

1. Node 24 で node --experimental-transform-types scripts/voices.mjs plan。manifest.ndjson は設定と件数、index.ndjson は出典・元ID・表示文・訳・発音文とキー、pending.ndjson は重複を除く初期計画。NFCと空白だけを正規化し句読点・疑問符を保持。採点原文は不変。孤立字母の62参照は除外。レビュー4件のうち 같이 は教材と共有。学習記録は固定教材を参照するので複製しない。個人の入力・履歴は読み込まない。
2. 以下は権利確認後の担当者のみ。private/resonance/rights.json に batch, store, web, download の真偽、evidence に対象サービス・規約URL・確認日・対象範囲、engine に許可済み生成経路の版、renderer に審査済みローカル実行ファイルのパスを指定。レンダラーは引数1の設定・textのJSONと引数2の出力先を受け取り MP3 を保存する。承認済みの実装は未提供。別話者、課金APIを指定しない。音声仕様を変えるときは版も上げる。
3. 上の plan を generate に替える。2並列、最大3試行、各45秒。1件ずつ private/resonance に保存し同条件で再開。バインド・チェックサムの不一致や破損があれば再生成。inspect は生成せず ffprobe と ffmpeg で形式、尺、無音、過大ピーク、端の異常、別文で同一ファイルを検査。status.json で失敗と未生成を区別。欠損を含め未達なら非ゼロ終了。生成状態をGitに載せない。
4. 自動判定だけで読みを確定しない。한국어、감사합니다、국물、같이、읽어요、価格、固有名、質問、最短・最長を含め、発音・連音・抑揚・頭尾を原文と聴き合わせる。曖昧な同音語、訳のない列、会話未収録は音だけの出題から除く。private/resonance/reviews.json は各生成キーに text, sha256, pronunciation（合格ならtrue）, unambiguous（聴取出題可能ならtrue）を保存。
5. release は配信とダウンロードの両許諾、検証結果、試聴合格の一致分だけ voice-public と released.ts に出力する。差分で出典を再審査。npm run build は公開索引にあるSHA-256名と実バイトのみ dist/voice に複写。個人用サンプルは拒否。Vite publicDirは無効。メタデータはJS内の索引、音声は同一サイトの独立ファイル。キャッシュは最大12件、選択確定済みの3問以内を準備。通常CIで生成なし。本人承認・マージを経るまで公開しない。
