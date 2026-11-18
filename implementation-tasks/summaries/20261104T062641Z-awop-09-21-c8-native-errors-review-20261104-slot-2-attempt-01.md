# awop-09-21-c8-native-errors-review-20261104 実行Summary

- Task: awop-09-21-c8-native-errors-review-20261104
- Worker: slot-2
- Attempt: b5dab9f0-2134-4625-b09e-4b23b9be6b57
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:26:41.195Z

## 実行結果

読み取り専用レビューで、既存の本番トランザクション境界の問題と、指定されたエラー移行の受入条件に残る問題を確認しました。実DB検証は指定どおり実施していません。

## 変更Path

- なし

## 検証

- git diff HEAD -- 指定された Control Plane のソースとテスト: 差分を確認。テスト、DB、外部接続は実行していません。

## Findings

- 報告（未検証）: 【C8要件・既存問題】src/control-server/runner-transport/task-transport.ts:2870 では Integration Evidence が独立したトランザクションで確定した後、同:2885 以降で Result の status・sequence の検査と再認可、通常 Result の保存を行います。後段が失敗または認可失効で拒否されても Evidence は残ります。これは HEAD にも存在する問題です。認可済み Result の受入と Evidence の確定を同じトランザクションで扱い、後段失敗時にロールバックされることを検証する必要があります。
- 報告（未検証）: 【移行の受入条件】src/control-server/workflow/integration-confirmation-contract.ts:95 は変更後も defineErrorFamily による IntegrationConfirmationError ファミリーを定義しており、カスタム Error ファミリーを残さないという本レビューの条件を満たしません。

## Follow-up

- 最終グループで専用テストDBを使用し、認可失効・後段保存失敗時の Evidence／Audit／通常 Result の原子性、競合と再送を検証してください。今回のモックによるロールバック確認は実DBの証明ではありません。
- Integration Confirmation の production consumer 全体と変更対象外の依存実装は宣言された読み取り範囲に含まれないため、Task の DONE 再検査と Audit の全経路は確認できていません。
