# INT-02 音源判定と再開

2026-12-23 UTC。Azure Speech 既製音声を第一候補とする。[音声一覧](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support)、[製品条項の Azure](https://www.microsoft.com/licensing/terms/product/MicrosoftAzure/all)、[公式料金](https://azure.microsoft.com/pricing/details/cognitive-services/speech-services/)、[REST](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech) は照会時 HTTP 403。契約種別・適用地域・TTSの生成物に関する原文・単価・通貨・適用日を確認できず。原文の引用なし。Edge 読み上げの試聴実績から Azure の権利を推定しない。batch / store / web / download は全て未確認。課金APIアクセスなし。クライアントのライセンスは根拠にならない。

## 計画と実績

[台帳](../resonance/manifest.ndjson)は固定教材2,458参照、発音未定義の孤立字母等62を除外。学校413参照を含む実教材1,074文5,443文字と、確認用4文のうち重ならない3文17文字で1,077文・5,460文字。NFCと空白を正規化し句読点を保持。原文・正答は不変。複数訳の17表記は同じ録音の候補でも聴取出題から外す。쓰다 は「書く」「かぶる」、밥 は表記揺れ。連音、同形異音は人の審査が必要。

新規生成0、機械検査合格0、量産音声の聴取0（未聴取1,077）、Web許諾0、ZIP許諾0、実収録0。inspect は未生成で終了1、キャッシュ0。私用基準3本はこの数に含めない。本人のZIPをタブ内で選択した場合だけ授業見本1文・主人公開始・先生歓迎を再生できる。追加の奥義・勝利・励ましは字幕、Expert は会話音源待ち。元話者の追加収録・利用許可が無く代役なし。先生＋5dBは処理済み。聖堂は音声未選択で開始できず、通常練習と学校は無音でも利用可。

## 承認前の試験

- Node 24、node --test scripts/azure.test.mjs。SSML のエスケープ、声・速度・ピッチ・音量・形式、登録外テキスト拒否、401/403即停止、429/500/タイムアウト最大3回、承認と予算拒否、複数訳を検証。
- FFmpeg/ffprobe を準備し node scripts/test-voice-cache.mjs。使い捨てディレクトリ・模擬 fetch・合成テスト信号のみ。代表1→再実行0→破損1→欠損1。1件成功後401で中断→再開時は保存分を再要求せず次で401。異文同一音源2件を検出、公開拒否。信号を成果物に残さない。実サービス疎通と発音は未評価。
- 実生成は ffprobe、全ファイルのデコード、尺、ピーク、無音、頭尾の振幅と重複を検査。自動判定だけでは発音や切れを保証できない。価格・駅名・連音・パッチム・質問・長短・同形異音を含め全件を聴き、音声キー・本文・ハッシュと紐づけて判定する。

## 承認時に必要なもの

単価を100万文字当たり P とすると、初回は 0.005460 P、全件最大3回は 0.016380 P。検査済み文字数 C を差し引き (5460−C)×3×P/1000000。空白・句読点込み本文の概算で、実際の課金対象・端数・税・為替は契約確認が必要。無料枠を仮定しない。現在の許可額は0。承認額は通貨・適用日と上式の金額を確認して決める。見積と課金単位が違う場合は実行せず計算方法を更新する。

1. ルートで node --experimental-transform-types scripts/voices.mjs plan。以降は末尾のモードを替える。キーはローカルプロセスの AZURE_SPEECH_KEY のみ。ブラウザ、Git、VITE_、CI やチャットには入れない。
2. 確認後のみ private/resonance/rights.json に engine（azure-speech-rest-v1）、region、evidence（対象契約・確認日・該当条文・URL・各用途の根拠）、batch / store / web / download の真偽、priceDate（YYYY-MM-DD）、currency（通貨3文字）、perMillion、cap（正の上限額）、spendApproved、sampleApproved を記録。設定ファイル自体は許諾の証明にはならない。
3. 一括生成・保管と費用の承認後に sample。ko-KR-SunHiNeural、−5%、+0Hz、+0%、24kHz mono 48kbps MP3。代表 저는 일본 사람입니다. を基準と比較。合格時のみ reviews.json のキーごとに text・sha256・pronunciation・unambiguous を記録し sampleApproved を有効化。
4. generate → inspect。逐次、各試行前に spent.json に予定文字数を予約、上限超過で停止。途中再開も台帳を保持。MP3 は検査後に rename。プロセス強制終了で active が残った場合は二重起動でないことと実請求を照合してから解除。status.json で要検査分を確認。
5. 全件検査・試聴後に限り release。現行の共有出力は Web とダウンロードの両許諾が必要。片方だけなら共有出力を拒否し、用途別の別出力が用意できるまで保留。本人用 SHA は拒否。配信候補の索引と voice-public をレビュー、npm run check、npm run e2e。生成は自動公開を伴わない。
