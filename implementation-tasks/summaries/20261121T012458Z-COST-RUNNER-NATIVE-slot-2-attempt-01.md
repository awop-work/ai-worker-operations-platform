# COST-RUNNER-NATIVE 実行Summary

- Task: COST-RUNNER-NATIVE
- Worker: slot-2
- Attempt: 8020c4ca-94e8-45b8-ae1a-ad35bb55c275
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-21T01:24:58.103Z

## 実行結果

3件のVM非Guestテストで、同一Swiftビルドをテストプロセス内で共有し、各ケースの実行ファイルを個別コピーに変更しました。対象テストを実行できなかったため、受入条件の検証は未完了です。

## 変更Path

- tests/integration/awop-05-11-c6-vm-task-boundary.test.ts

## 検証

- git diff --check: 成功
- npm run typecheck: 成功
- ./node_modules/.bin/tsc -p tsconfig.test.json --noEmit: 実行中に中断。テストを含む型検査は未完了
- 一時ディレクトリへのテストコンパイルと対象3件・各単独起動: 後片付けを含むコマンドが実行環境に拒否され、未実行。権限制限は回避していません

## Findings

- 報告（未検証）: 固定コミットceec19caと現行の対象3件で、3 Swiftソースの順序とコンパイルフラグが一致することを確認しました。コード上の対象ビルド箇所は3から1になりましたが、実行回数は未実測です。
- 報告（未検証）: トップレベルのtest登録は固定コミットと現行でともに37件です。
- 報告（未検証）: R9のentitlements付きad-hoc署名は個別コピーに対して維持し、TaskControl Agentの型検査とrealGuest入口も維持しました。
- 報告（未検証）: production native CLIとUI harnessの共有変更は行っていません。既存の他者差分は保持しました。

## Follow-up

- 対象3件を同一プロセスおよび各単独プロセスで実行し、失敗・skipがないこととcold compileを確認してください。
- 実行時のコンパイル回数と、production native CLI 2件およびUI harness 6件のソース・フラグ差を確認してください。
