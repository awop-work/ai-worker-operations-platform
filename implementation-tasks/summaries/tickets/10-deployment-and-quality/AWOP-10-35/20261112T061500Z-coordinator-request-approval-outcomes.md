# Request承認と会話のエラー処理整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み
- Execution Repository: web

## 実行結果

承認・会話APIで想定内の失敗を合成 `Error` に入れて再判別する処理を、明示的な結果に変更した。CSRF、HTTP分類、送信の冪等性、Plan未作成とアクセス拒否の区別を維持した。並列取得の失敗時はもう一方を待たず再試行し、Requestまたは会話の読取権限が失われたときは対象の画面状態を消去し、古い応答による再表示を防ぐ。

## 変更Path

- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval.tsx`
- `src/app/request-conversation-state.ts`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `tests/request-message-retry.test.ts`

## 検証

- Web製品・テストのTypeScript検査と対象Lint: 成功。
- 承認API・送信再試行テスト45件、画面状態テスト38件: 成功、skipなし。
- 選択質問の消去、アクセス失効と遅延応答、明示再読込、承認前・送信前後・再送後の読取失敗を確認。
- 対象exportのWeb内参照、パッチ適用後の6ファイル一致、`git diff --check`: 成功。
- 静的レビュー2回で検出したアクセス失効時の2点を修正し、再確認で新しい具体的回帰は報告されなかった。レビュー時の対象パッチから、最終版には追加テストだけを加えた。
- ブラウザー実操作は横断最終検証で行う。正式受入は別途確認が必要。
