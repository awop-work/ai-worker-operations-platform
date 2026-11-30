# native-error-audit-assignment-20261102 実行Summary

- Task: native-error-audit-assignment-20261102
- Worker: slot-2
- Attempt: cee82aba-bcf5-4e21-bc24-200fbde88765
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:26:26.103Z

## 実行結果

Task Assignment と Queue のエラー構築を読み取り専用で調査した。一部に実際の識別・分類利用を確認したが、全 factory・wrapper と呼出経路の分類は完了していない。削除可能と断定できる family は特定していない。

## 変更Path

- なし

## 検証

- 静的な参照検索とソース確認: 実施。テスト実行、編集、外部接続は契約に従い実施していない。

## Findings

- 報告（未検証）: 観察事実：src/shared/error-family.ts の defineErrorFamily は発行したオブジェクトを WeakSet に登録し、guard が参照同一性で識別する。name や code が同じ通常の Error への置換は guard の結果を変える。
- 報告（未検証）: 実際に消費：QueueValidationError は src/control-server/task-assignment/queue/queue-contract.ts:174 で定義され、queue/queue-repository.ts:1121、:1470 などの catch が識別してそのまま再送出する。他の例外は repository invariant に変換されるため、分類を維持する必要がある。tests/unit/awop-06-queue-conflict-projection-guard.test.ts:27 は code も検証する。
- 報告（未検証）: 実際に消費：TaskAssignmentError は src/control-server/task-assignment/task-assignee-operation.ts:15 で定義され、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:45 の API 応答分類と src/control-server/persistence/task-assignee-repository.ts:237 の再送出に利用される。ClaimReservationError も claim-reservation/claim-reservation-transaction.ts:356、:467、:716 と cli-task-receipt-production.ts:521、:552 で分類される。
- 報告（未検証）: 実際に消費：cli-task-read-production.ts:431 の ReadGateError は reasonCode を持ち、:803 の catch が認証・binding・アクセス拒否を一般的な TASK_READ_UNAVAILABLE と区別する。claim-reservation/claim-reservation-transaction-runtime.ts:6 の savepointFailure は Error ではないが同一性 guard を持ち、task-group/child-task-receipt-transaction.ts:720 で競合と共に再送出される。
- 報告（未検証）: 実際に消費：QueueDependencyCycleError は queue/queue-ordering.ts:199 で cycle を付けて送出され、tests/unit/awop-06-05-queue-ordering.test.ts:361 が identity guard を検証する。テスト上の利用は確認したが、cycle・code・name の本番側を含む全消費経路は未確定。
- 報告（未検証）: 不確定：queue/queue-admission.ts の AdmissionValidationError、AdmissionPolicyError、queue/queue-scheduler.ts の FairSchedulerValidationError、OperationQueueValidationError、queue/waiting-resume.ts の WaitingTaskResumeError は、検索上 guard の本番呼出を確認できなかった。しかし generic catch、code・name・message、公開経路の追跡は未完了であり、不要とは判定できない。AdmissionRejectedError は tests/unit/version-guard.test.ts:67 で識別とフィールドが検証される。
- 報告（未検証）: 不確定：cli-task-read.ts:24 と cli-task-receipt.ts:26 の unavailable wrapper は name と code を設定する。対応する runner API の route-implementation.ts:93 および claim/route-implementation.ts:90 は code を読むが、いずれも該当分岐と既定分岐が同じ 503 を返す。個々の呼出元・generic catch・テストの全経路を追っていないため、構築の削除や簡略化を確定提案しない。
- 報告（未検証）: 維持すべき要件：requirements/06-task-assignment.md:33-43 は受領と割当の原子性、現時点の認可・binding・競合再確認、Queue 上限時の安定した理由と retry 時刻を要求する。同文書:102 は公平性と安全操作の優先処理を要求する。エラー整理ではこれらの失敗分類、rollback、再試行および stale 処理を保存する必要がある。

## Follow-up

- 未調査の全 family、直接 Error 構築、throw-only wrapper と guard について、呼出元から generic catch、API・DB 境界まで追跡し、code・field・name・message・参照同一性の各消費を分類する。
- 削除可能と判断する候補ごとに、対象 source と test のパス、既存の振る舞いテスト、および認可・競合・失敗分類への影響を確認する。
