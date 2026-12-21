# 한글 Quest

PCで두벌식の配置を覚え、最終的に意味から韓国語を打てるようにする練習ゲーム。初回は半角英数で K J H N L M を打つ。画面のハングルと右手の指を確認し、ミスした母音だけ最後に再挑戦する。時間制限・減点・通信・永続化はなし。初期の6母音は練習用の部分集合。

## 最初の起動
Node.js 24 と npm を使用。ネットワークのある環境で最初の一度だけ npm install を実行し、依存関係と生成された package-lock.json をレビューして初回PRに含める。以降は npm ci。初回PRではCIもロックファイル候補を生成する。main では npm ci のためマージ前に必ずコミットする。

    npm install
    npm run dev
    npm run check
    npx playwright install chromium
    npm run e2e

開発URLは http://localhost:5173/hangul-quest/ 。check は lint、型、Vitest、ビルド、成果物の簡易検査を順次実行。E2E はビルド後に実行する。React版は初期ドラフト。依存取得、型検査、CI、実機IMEを含む受入は未完了。

## 公開の準備
1. 変更は作業ブランチで行う。
2. Settings → Pages の Source を GitHub Actions にする。main のルールでPR経由を必須にし、直接pushと迂回を制限する。初回PRの検査後に verify を必須にする。単独開発で自分がPR作成者になる場合は、別人の承認必須設定で詰まらないよう、本人の試遊と手動マージを承認記録とする。自動マージは使わない。
3. docs/issues.md の項目を必要な順に登録。初回PRは基盤と6母音を一緒に確認する。CI成功、差分と配信物の目視確認、人間の試遊を経てマージ。main の push で再検査後 dist だけを公開する。ワークフロー単独では直接pushを防げない。
4. https://p-lolo.github.io/hangul-quest/ で初回表示、再読込、キー入力を確認。APP_BASE はActionsで名前から設定。カスタムドメインやユーザーサイトのルート公開は対象外。画面遷移にURLルーターは不要。

## 運用
最初は「readyを1件、AGENTS.mdに従ってPRまで」で開始。GitHubへの書込権限がない場合はローカル差分とPR案まで。定期実行やレビューの自動化は手動で2周してから検討。OSSライセンス未決定。公開前に再利用を許可する範囲を決める。

## データ境界
公開対象はコードと自作例だけ。将来の同期はローカル専用スクリプト → private/ 内のJSON → ファイル選択 → 検証 → IndexedDB。履歴は localStorage。復元と削除も用意する。ブラウザ保存はオリジン単位。同じ OWNER.github.io の別プロジェクトを信頼できない場合は個人データの取込を避け、専用オリジンを使う。保存キーの接頭辞は衝突防止用。公開PRで受け取ったコードに本物のデータを渡さない。

参考 [Vite](https://vite.dev/guide/static-deploy) · [GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Codex](https://developers.openai.com/codex/integrations/github/)
