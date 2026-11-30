# control-invite-lifecycle-native-errors-20261104 実行Summary

- Task: control-invite-lifecycle-native-errors-20261104
- Worker: slot-3
- Attempt: 40c8ba39-0004-4b39-b669-0406e8b80c61
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T04:11:19.664Z

## 実行結果

マッピング層の例外送出専用コールバックを除去し、通常の Error を直接送出するよう変更しました。ライフサイクル全体の移行と検証は未完了です。

## 変更Path

- src/control-server/invite/invite-lifecycle.ts
- src/control-server/invite/invite-lifecycle-mapping.ts

## 検証

- ./node_modules/.bin/eslint src/control-server/invite/invite-lifecycle.ts src/control-server/invite/invite-lifecycle-mapping.ts: 成功
- git diff --check -- src/control-server/invite/invite-lifecycle.ts src/control-server/invite/invite-lifecycle-mapping.ts: 成功
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/invite-lifecycle.test.ts: 失敗。ソースの直接実行では import alias を解決できず、テストは実行されていません。
- npm run typecheck:control-plane-tests: 完了前に中断。型検査結果は未確認です。
- npm run build:control-plane-tests: テスト用 TypeScript コンパイルの完了前に中断。コンパイル済みテストは実行できていません。

## Findings

- 報告（未検証）: InviteLifecycleError の factory、predicate、入力層のコールバック、HTTP 応答側の例外コード判定は残っています。
- 報告（未検証）: トランザクション内の失敗はロールバックと競合時の HTTP 応答に関わるため、任意の例外フィールドを信用しない明示的な結果への移行を、直接呼び出し元と一体で行う必要があります。
- 報告（未検証）: 実 DB、ソケット、ブラウザー、メールの検証は指定どおり実行していません。

## Follow-up

- 残るライフサイクル・入力・HTTP 応答の移行と既存 fixture の更新を完了し、対象テストと型検査を再実行してください。
- 最終検証で実 DB の競合・ロールバックと外部境界を確認してください。
