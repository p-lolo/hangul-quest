# 한글 Quest

PCで두벌식の配置を覚え、最終的に意味から韓国語を打てるようにする練習ゲーム。初回は半角英数で K J H N L M を打つ。画面のハングルと右手の指を確認し、ミスした問題だけ最後に一度ずつ再挑戦する。時間制限・減点・通信・永続化はなし。初期の6母音は練習用の部分集合。

## 4ステージの試遊

半角英数で Shift を押さずに入力。黄色が次のキー、チェックが入力済みの部分。クリア後に次へ進むか、上のボタンから別のステージを最初から遊べる。切替時に途中経過はリセットされる。

| ステージ | 文字 | キー |
| --- | --- | --- |
| 母音の森 | ㅏ ㅓ ㅗ ㅜ ㅣ ㅡ | K J H N L M |
| 子音の丘 | ㄱ ㄴ ㅁ ㅇ ㅎ | R S A D G |
| 音節の橋 | 가 나 마 아 하 | RK SK AK DK GK |
| パッチム入門 | 한 | GKS |

- 母音で K H と打ち、ㅓ と ㅗ の線の向きを比較。J H N L M と続け、最後に J を復習する。
- パッチムで G A と打ち、中声の K を待つことを確認。K S と続けてから G K S で音節を復習し、「もう一度遊ぶ」で進捗が戻ることを確認。

変換用の `toKeys` は NFC 正規化後の現代ハングル音節と基本配列で表せる互換字母を受け付け、大文字で Shift を表す。空文字は空文字を返し、空白など対象外の文字を含む場合は RangeError。画面の英字はキートップ表記で、練習は Shift 不要の字母に限定している。

## 最初の起動
Node.js 24 と npm を使用。依存は package-lock.json で固定。開発時は以下のコマンドを使う。

    npm ci
    npm run dev
    npm run check
    npx playwright install chromium
    npm run e2e

開発URLは http://localhost:5173/hangul-quest/ 。check は lint、型、Vitest、ビルド、成果物の簡易検査を順次実行。E2E はビルド後に実行する。実機での韓国語IMEの検証は #3 で行う。

## 公開の準備
1. 変更は作業ブランチで行う。
2. Settings → Pages の Source を GitHub Actions にする。main のルールでPR経由を必須にし、直接pushと迂回を制限する。初回PRの検査後に verify を必須にする。単独開発で自分がPR作成者になる場合は、別人の承認必須設定で詰まらないよう、本人の試遊と手動マージを承認記録とする。自動マージは使わない。
3. Issue #1〜#6 を参照。初回PRは基盤と6母音を一緒に確認する。CI成功、差分と配信物の目視確認、人間の試遊を経てマージ。main の push で再検査後 dist だけを公開する。ワークフロー単独では直接pushを防げない。
4. https://p-lolo.github.io/hangul-quest/ で初回表示、再読込、キー入力を確認。APP_BASE はActionsで名前から設定。カスタムドメインやユーザーサイトのルート公開は対象外。画面遷移にURLルーターは不要。

## 運用
最初は「readyを1件、AGENTS.mdに従ってPRまで」で開始。GitHubへの書込権限がない場合はローカル差分とPR案まで。定期実行やレビューの自動化は手動で2周してから検討。OSSライセンス未決定。公開前に再利用を許可する範囲を決める。

## データ境界
公開対象はコードと自作例だけ。将来の同期はローカル専用スクリプト → private/ 内のJSON → ファイル選択 → 検証 → IndexedDB。履歴は localStorage。復元と削除も用意する。ブラウザ保存はオリジン単位。同じ OWNER.github.io の別プロジェクトを信頼できない場合は個人データの取込を避け、専用オリジンを使う。保存キーの接頭辞は衝突防止用。公開PRで受け取ったコードに本物のデータを渡さない。

参考 [Vite](https://vite.dev/guide/static-deploy) · [GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Codex](https://developers.openai.com/codex/integrations/github/)
