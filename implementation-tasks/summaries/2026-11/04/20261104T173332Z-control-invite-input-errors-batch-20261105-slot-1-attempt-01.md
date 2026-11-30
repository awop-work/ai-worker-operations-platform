# control-invite-input-errors-batch-20261105 実行Summary

- Task: control-invite-input-errors-batch-20261105
- Worker: slot-1
- Attempt: 24473e04-c973-40b4-a8bd-88b7ca880c51
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T17:33:32.291Z

## 実行結果

呼び出し経路と既存の例外処理を調査しましたが、実装は未完了です。ファイルは変更していません。

## 変更Path

- なし

## 検証

- npx --no-install eslint src/control-server/invite/invite-contract.ts src/control-server/persistence/invite-repository.ts 'src/app/api/projects/[projectId]/invites' tests/unit/invite-repository.test.ts tests/unit/invite-lifecycle.test.ts tests/unit/invite-acceptance.test.ts: 成功
- git diff --check: 成功
- npm run typecheck:control-plane-tests: 完了前に中断。型検査は未検証。
- npm run build:control-plane-tests: 完了前に中断。コンパイル済みの Invite テストは未実行。

## Findings

- 報告（未検証）: Repository の parseContract は既存の repository error を再送出し、それ以外の例外に文字列の field があれば、その値を入力エラーへ転送します。field がなければフィールドなしの入力エラーになります。
- 報告（未検証）: 検証失敗をすべて呼び出し元のフィールド名に置き換えると、検証中に発生した任意の例外に付いた field の既存動作が変わります。通常の不正入力と予期しない例外を区別する実装が必要です。
- 報告（未検証）: 永続データの検証は parsePersistedContract が例外を invariant failure に変換します。対象の入力検証とメール条件の整理は未実施です。

## Follow-up

- 既存の任意例外の field 転送と評価順序を保つ型付き検証結果を実装し、関連テストを更新してください。
- コンパイル済み fake Invite unit tests、対象型検査、lint、diff check を変更後に実行してください。実 DB、競合、ブラウザー検証は指定どおり最終の grouped verification に残してください。
