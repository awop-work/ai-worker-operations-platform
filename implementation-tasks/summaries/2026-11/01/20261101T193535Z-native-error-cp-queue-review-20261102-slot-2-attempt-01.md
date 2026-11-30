# native-error-cp-queue-review-20261102 実行Summary

- Task: native-error-cp-queue-review-20261102
- Worker: slot-2
- Attempt: 1429433f-a08e-4c76-bb7b-c018ef41e5e0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:35:35.871Z

## 実行結果

確認した差分と呼び出し経路に、修正を要する具体的な欠陥は見つかりませんでした。旧スナップショットに存在しない integration test と、例外伝播先の全経路は比較・追跡できていません。

## 変更Path

- なし

## 検証

- shasum -a 256 <prior snapshot>/src/control-server/task-assignment/queue/queue-admission.ts: 指定された SHA256 接頭辞 e117f9c82572 と一致。
- diff -u <prior snapshot>/src/control-server/task-assignment/queue/queue-admission.ts src/control-server/task-assignment/queue/queue-admission.ts: 入力・ポリシー検証エラーの固有 family と code を通常の Error に置換。メッセージと各 throw の位置は維持。容量判定と AdmissionRejectedError の実装に差分なし。
- diff -u <prior snapshot>/tests/unit/control-server/task-assignment/queue/queue-admission.test.ts tests/unit/control-server/task-assignment/queue/queue-admission.test.ts: 差分なし。
- diff -u <prior snapshot>/tests/unit/awop-04-13-result-continuation.test.ts tests/unit/awop-04-13-result-continuation.test.ts: 不正ポリシーの検証条件が code から既存メッセージに変更された。

## Findings

- 報告（未検証）: 指摘事項なし。src/control-server/task-assignment/queue/queue-admission.ts:615 ではポリシー、要求、使用量、日時の検証順が維持され、同:555 以降の安全容量、設定不足、Project 上限、Service 上限と retryAt の判定にも差分はありません。
- 報告（未検証）: 確認した範囲では削除されたエラー名・code の利用先はなく、src/control-server/health.ts:35、src/control-server/task-assignment/queue/queue-repository.ts:762、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:377 の汎用 catch は従来どおり失敗を処理します。Production composition は src/auth/server-production-runtime.ts:872 で不正ポリシーを引き続き拒否します。
- 報告（未検証）: AdmissionRejectedError の生成、identity 判定、rejection・code・reasonCode・retryAt は src/control-server/task-assignment/queue/queue-admission.ts:130 で維持されています。Queue と Claim の永続化経路はそれぞれ独自の rejection error を生成し、Queue 側は容量判定前にロックと generation 再確認を行います（src/control-server/task-assignment/queue/queue-repository-operations.ts:630、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:233）。
- 報告（未検証）: テスト上の残余リスク: tests/unit/control-server/task-assignment/queue/queue-admission.test.ts は容量・retry・token 解放を扱いますが、複数の不正値が同時に存在する場合の検証優先順や、runWithAdmission の rejection と finally 解放を直接固定していません。
- 報告（未検証）: 未追跡: 旧スナップショットには tests/integration/awop-04-13-result-continuation.test.ts がなく、現行版との比較はできませんでした。また、各永続化・HTTP 呼び出し元から最終応答までのすべての汎用 catch と、スコープ外の利用者は追跡していません。テストは指示に従い実行していません。

## Follow-up

- なし
