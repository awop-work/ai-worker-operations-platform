# decision-fix-cp-cancel-error-mapping-remaining 実行Summary

- Task: decision-fix-cp-cancel-error-mapping-remaining
- Worker: slot-1
- Attempt: ec9b992a-a279-43b3-8ddf-869d2dab48d6
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:24:29.847Z

## 実行結果

6つのCancel/Revertエラー所有者でコードからメッセージへの判断を明示し、PULL_REQUEST sourceの一致と3種類の不一致を既存Revert terminal testに追加しました。

## 変更Path

- src/control-server/task-assignment/cancel-state-machine.ts
- src/control-server/task-assignment/cancel-review-remote-handoff.ts
- src/control-server/task-assignment/cancel-review-state-machine.ts
- src/control-server/persistence/cancel-terminal-application-repository.ts
- src/control-server/workflow/finalizer/revert-request-terminal.ts
- src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts
- tests/integration/awop-07-12-c1-revert-request-terminal.test.ts

## 検証

- npm run build（隔離した現行Protocol）: 成功。
- tsc -p tsconfig.cancel-scratch.json && npm run rewrite:imports -- --root-dir . --out-dir dist/control-plane-tests: 隔離環境で対象9スイートをstrict compileし、importを書き換えて成功。
- node --test（隔離ビルドの対象Cancel state、handoff、remote Cancel、Revert binding、Revert terminalの9スイート）: 62 pass、0 fail、0 skip。
- 変更前後のエラー生成関数の比較: 既知34コードと各系統の未知コードについて、fieldの有無とretryable指定を含む160ケースが一致。
- eslint（変更した7ファイル）: 成功。
- git diff --check: 成功。
- npm run build:control-plane-tests: 全テスト対象のコンパイルは中断し、指定対象に絞ったstrict compileを実行しました。

## Findings

- 報告（未検証）: 変更後のsource SHA-256先頭12桁はwrite_scope順に a72a6f537bd5、7bd3da4e30dd、e4b652171a03、413e72b727c1、7ede4d48d8fa、6c9842ee1d1c。Revert terminal testは796cc78ab721。
- 報告（未検証）: 実行したunit testのSHA-256先頭12桁は、cancel state 918b2228972d、R1 22dd3d3821ca、R2 e9ba1851720d、R3 1b2a5d1efed5、R4 e2db3e7aa898、R5 42e2073142da、R6 2f656a743173、remote contracts 08578e537c3a。
- 報告（未検証）: 既存のCOMMITケースと予約維持ポリシーを保持しました。変更範囲内の不要になった旧分岐は確認済みです。
- 報告（未検証）: DBとbrowserの最終検証は契約どおりCoordinator担当です。

## Follow-up

- なし
