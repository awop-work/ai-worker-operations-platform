# control-invite-native-errors-20261104 実行Summary

- Task: control-invite-native-errors-20261104
- Worker: slot-3
- Attempt: 2b5efddf-f674-4df8-9218-a3b17e338878
- Outcome: blocked
- Execution Repository: control-plane
- Updated At: 2026-11-03T19:55:57.146Z

## 実行結果

直接の API 呼び出し側が書き込み範囲外のため、契約を混在させずに変更を完了できません。既存差分を保持し、ファイルは変更していません。

## 変更Path

- なし

## 検証

- git status --short -- src/control-server/invite/invite-acceptance.ts src/control-server/invite/invite-lifecycle.ts src/auth/invite-production-composition.ts tests/unit/invite-acceptance.test.ts tests/unit/invite-lifecycle.test.ts tests/integration/awop-02-05-invite-lifecycle tests/integration/awop-invite-production-composition.test.ts: 対象の8ファイルに既存差分があることを確認しました。
- focused synthetic unit tests and scoped typecheck: 関連する変更を完了できなかったため未実行です。DB、ソケット、ブラウザー、メールの統合検証も指定どおり実行していません。

## Findings

- 報告（未検証）: src/app/api/invites/[token]/accept/route-implementation.ts は例外の code を読み、入力不正、既存メンバー、競合を HTTP 応答に変換しています。
- 報告（未検証）: src/app/api/projects/[projectId]/invites/route-serialization.ts は任意の例外の code を読み取っており、issue、reissue、revoke、decline、confirmation-code の各ルートがその分類に依存しています。結果型への移行には直接の呼び出し側の同時変更が必要です。
- 報告（未検証）: 現状の任意例外の code による分類は、偽装された例外フィールドを信頼しないという受入条件を満たす実装へ変更する必要があります。

## Follow-up

- 書き込み範囲に src/app/api/invites と src/app/api/projects/[projectId]/invites の直接の呼び出し側、および該当する既存ルートテストを追加して再割り当てしてください。
