# protocol-conversation-error-family-migration-20261105 実行Summary

- Task: protocol-conversation-error-family-migration-20261105
- Worker: slot-1
- Attempt: 7383caa7-bde6-41e5-92b0-65ba9bf8ed18
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-05T03:57:01.657Z

## 実行結果

現状のエラー経路と検証結果を確認しましたが、移行の実装は完了していません。ファイルは変更していません。既存の未コミット差分は保持しました。

## 変更Path

- なし

## 検証

- npm run build: 成功
- npm run typecheck: 成功
- npm run test:types: 成功
- node --test --experimental-strip-types tests/runner-protocol-contract.test.ts tests/repository-impact-analysis.test.ts tests/repository-scope-assessment.test.ts tests/boundary-entrypoints.test.ts: 成功: 94 tests
- node --test --experimental-strip-types tests/shared-contracts.test.ts tests/operation-identity.test.ts tests/result-event-delivery.test.ts: 成功: 28 tests
- node --test --experimental-strip-types tests/initial-impact-supervisor-proposal.test.ts: 成功: 6 tests
- git diff --check: 成功

## Findings

- 報告（未検証）: RunnerConversationContractError と runnerConversationFailure は残存し、record、identifier、text、payload、approved plan、result の各経路で通常の不正入力に使用されています。
- 報告（未検証）: 結果配送 envelope は既に INVALID_FORMAT と INVALID_RESTORE_GENERATION を区別しますが、内部 result parser は装飾エラーを送出するため、そのまま公開しても通常の不正入力と予期しない例外を正しく区別できません。
- 報告（未検証）: Control Plane の delivery route は現在 parser を呼び、route-support は RUNNER_CONVERSATION_CONTRACT_INVALID を 400、それ以外の未分類例外を 503 に変換します。単純な built-in Error への置換では応答が変わります。
- 報告（未検証）: 実行した検証は既存スナップショットの結果であり、移行後の受け入れ条件を証明するものではありません。

## Follow-up

- Protocol 内の通常の検証失敗を明示的な outcome として result 配送境界まで伝播し、装飾 Error、throw-only relay、旧公開 export と関連テストを置換してください。
- 後続の Control Plane 変更では delivery route が新しい outcome の通常の契約不正を従来の 400 RUNNER_CONVERSATION_CONTRACT_INVALID に変換し、invalid restore generation と予期しない例外を従来どおり 503 として扱う必要があります。旧 RequestConversationContractError wrapper も移行対象です。
- 移行後に指定された Protocol 検証を再実行し、最終スナップショットの全体テスト・配布確認と consumer の型検査・統合検証を実施してください。
