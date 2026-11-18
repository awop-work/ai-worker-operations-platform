# ロールバック・競合再試行のエラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T01:08:19Z

## 実行結果

ペアリング登録のロールバック通知とTask Group表示の競合再試行から、専用エラーの生成・発行元登録を削除した。それぞれ通常の `Error` を内部の通知として使い、登録拒否と再認証失敗の区別、競合時の再試行と失敗時の処理を維持した。

## 変更Path

- `src/control-server/persistence/pairing-code-store.ts`
- `src/control-server/persistence/task-group-dashboard-display.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts`

## 検証

- 分離コピーで `npm run typecheck:run`、変更PathのLint、ペアリング・登録・Task Group・Dashboardの関連テスト68件が成功、skip なし。
- 登録と再認証の失敗分類、競合後の成功と3回失敗時の停止を確認。
- 反映後、対象4ファイルが検証したコピーと一致し、`git diff --check` が成功。
- 対象の実DBテストは未実施。

## Findings

- DB transactionの例外送出によるrollbackは維持しているが、実DBでの並行性・原子性確認は未了。

## Follow-up

- ペアリングとTask Groupの実DB統合テストを実行し、結果を独立レビューする。
