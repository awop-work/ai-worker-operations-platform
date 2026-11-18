# native-error-cp-impact-20261102 実行Summary

- Task: native-error-cp-impact-20261102
- Worker: slot-1
- Attempt: 248b3b36-f600-4d8d-bdcd-749847b949db
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:15:44.462Z

## 実行結果

Task Impact の未使用エラーファミリーを組み込み Error に置き換え、既存の安全なメッセージを維持しました。対象テストと Baseline 適用 fixture を更新しました。単体テストはソース直接実行時の alias 解決で失敗しており、実行結果の確認が残っています。

## 変更Path

- src/control-server/analysis/task-impact.ts
- src/control-server/analysis/task-impact-workflow.ts
- tests/unit/awop-08-06-task-impact-stages.test.ts
- tests/unit/awop-08-06-verified-impact-workflow.test.ts
- tests/integration/awop-08-06-verified-impact-workflow.test.ts
- tests/unit/awop-08-03-change-set-draft.test.ts
- tests/integration/awop-08-07-c1-baseline-apply.test.ts

## 検証

- git diff --check: 成功。
- npx eslint src/control-server/analysis/task-impact.ts src/control-server/analysis/task-impact-workflow.ts tests/unit/awop-08-06-task-impact-stages.test.ts tests/unit/awop-08-06-verified-impact-workflow.test.ts tests/integration/awop-08-06-verified-impact-workflow.test.ts tests/unit/awop-08-03-change-set-draft.test.ts tests/integration/awop-08-07-c1-baseline-apply.test.ts: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-06-task-impact-stages.test.ts tests/unit/awop-08-06-verified-impact-workflow.test.ts tests/unit/awop-08-03-change-set-draft.test.ts: 失敗。ソース直接実行時に @/ alias を解決できず、テスト本体は実行されませんでした。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-06-task-impact-stages.test.ts tests/unit/awop-08-06-verified-impact-workflow.test.ts tests/unit/awop-08-03-change-set-draft.test.ts: 失敗。同じく alias 解決前に停止しました。

## Findings

- 報告（未検証）: 変更前 SHA256 は task-impact.ts が 3f995ad259ed8e7d88a5b8d305fbbcfa33fe87b4a275b7cf0f50f9ba22f5230f、task-impact-workflow.ts が 3350c61cda7f6eaeea44eed1bffdbbaa35fa0ea9678e1bc1ad6870ea55c33767、共有テストが 0a38444fbc5d6dc09496b4bc6a5d13c794313b3152642423bef56233d1dbbe9c で、指定値と一致しました。
- 報告（未検証）: 契約エラーは workflow mapping で repository invariant、memory seed で入力不正、incremental consistency で入力不正に一律変換されます。Task Plan admission では transaction を抜け、repository の汎用 code 判定は P2002 のみを特別扱いし、それ以外を unavailable に変換します。対象エラーの code、field、identity は使用されていません。
- 報告（未検証）: Workflow の production caller は incremental consistency で、baseline の失敗を種類によらず retryable waiting に変換します。repository 側では P2002／P2034 と repository エラー identity を識別し、MapConstraintError の code も phase 遷移の分類に使用するため維持しました。
- 報告（未検証）: 08-07 fixture は Contract digest を正本 fixture に合わせ、確認時刻と COMMIT／REMOTE の内容証拠を追加しました。実 DB での成立は未確認です。
- 報告（未検証）: 既存差分を保持し、対象エラーファミリーの旧参照を検索して残存がないことを確認しました。対象実装は既存ファイル内で簡素化し、新規ファイルへの分割は行っていません。

## Follow-up

- Coordinator が指定されたグループコンパイル、対象単体テスト、および隔離された DB 統合テストを実行し、08-07 fixture と transaction／Remote 検証を確認してください。
