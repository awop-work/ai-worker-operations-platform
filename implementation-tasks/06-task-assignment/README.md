# IP-06 Task受領とTask Group

- 要件：[06 Task受領とTask Group](../../requirements/06-task-assignment.md)
- 実装計画：[IP-06 Task受領とTask Group](../../implementation-plan.md#ip-06-task受領とtask-group)
- 標準工数：45人日

## チケット

| ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-06-01 | [受領Eligibility predicate](./tickets/AWOP-06-01.md) | 6 | AWOP-07-03、AWOP-08-03 |
| AWOP-06-02 | [Claim、Lease、Reservation、Executionの原子Transaction](./tickets/AWOP-06-02.md) | 10 | AWOP-06-01、IP-01 |
| AWOP-06-03 | [同時受領試験](./tickets/AWOP-06-03.md) | 6 | AWOP-06-02 |
| AWOP-06-04 | [Task Group全件予約](./tickets/AWOP-06-04.md) | 7 | AWOP-06-02 |
| AWOP-06-05 | [FIFO、依存、Queue](./tickets/AWOP-06-05.md) | 5 | AWOP-06-02、AWOP-07-03 |
| AWOP-06-06 | [WAITING時Lease解放と占有維持](./tickets/AWOP-06-06.md) | 5 | AWOP-06-05、AWOP-05-09 |
| AWOP-06-07 | [複数Runner Binding](./tickets/AWOP-06-07.md) | 3 | AWOP-06-01、AWOP-05-05、AWOP-05-07 |
| AWOP-06-08 | [再開優先と新Execution](./tickets/AWOP-06-08.md) | 3 | AWOP-06-06、AWOP-06-07 |
| **合計** |  | **45** |  |

## Decision追補

AWOP-06-09はA-25／B-09のDecision追補であり、下表の4人日は領域の標準工数45人日に含めない。

| ID | チケット | 人日 | 主な依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-09 | [Project公平なAdmissionと安全処理予約](./tickets/AWOP-06-09-project-fair-admission.md) | 4 | AWOP-13-20、AWOP-06-05、AWOP-02-07 | DONE |

### AWOP-06-09 PR #17統合Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-09-R1 | [Admission受領Transaction・安全Queue修正](./tickets/AWOP-06-09-R1-pr17-admission-transaction.md) | 5 | AWOP-06-09 | DONE |
| AWOP-06-09-R2 | [公平Scheduler接続・受領Eligibility原子性修正](./tickets/AWOP-06-09-R2-pr17-scheduler-atomic-eligibility.md) | 5 | R1 | DONE |
| AWOP-06-09-R3 | [PR #17最新mainコンフリクト解消](./tickets/AWOP-06-09-R3-pr17-main-conflict-resolution.md) | 1 | R1、R2、最新main | DONE |
| AWOP-06-09-R4 | [安全操作の製品経路追補](./tickets/AWOP-06-09-R4-safety-product-paths.md) | 5 | R2、AWOP-06-06、AWOP-05-11 | DONE |

## 着手状況（2026-09-10）

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-06-05 | DONE | `coordination/awop-06-05` | — |

### AWOP-06-05 PR #95 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-05-R1 | [PR #95 Queue競合集合と信頼Clockの修正](./tickets/AWOP-06-05-R1-pr95-queue-contention-clock.md) | 4 | AWOP-06-02、AWOP-07-03 | DONE |
| AWOP-06-05-R2 | [PR #95 直接競合frontierの修正](./tickets/AWOP-06-05-R2-pr95-direct-contention-frontier.md) | 3 | R1、AWOP-06-02、AWOP-07-03 | DONE |

### AWOP-06-01 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-01-C0 | [Eligibility入力と純粋Predicate](./tickets/AWOP-06-01-C0-eligibility-input-predicate.md) | 3 | 親の先行依存 | DONE |
| AWOP-06-01-C1 | [Eligibility理由と契約試験](./tickets/AWOP-06-01-C1-eligibility-reasons-contract.md) | 3 | C0 | DONE |

### AWOP-06-01 親Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-01-I1 | [Project／Task／Runner Eligibility統合試験](./tickets/AWOP-06-01-I1-eligibility-integration.md) | 1 | C0、C1、07-03、08-03、02-03、05-05 | DONE |

### AWOP-06-01 PR #83 CI修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-01-C0-F1 | [PR #83 C0 Eligibility Test型整合追補](./tickets/AWOP-06-01-C0-F1-pr83-ci-type-fix.md) | 0.5 | AWOP-06-01-C0 | DONE |
| AWOP-06-01-R1 | [PR #83 Review Eligibility境界追補](./tickets/AWOP-06-01-R1-pr83-review-eligibility-boundary.md) | 1 | AWOP-06-01-C0-F1 | DONE |

### AWOP-06-02 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-02-C0 | [Claim・Lease・Reservation原子Transaction](./tickets/AWOP-06-02-C0-claim-reservation-transaction.md) | 4 | AWOP-06-01、DB排他契約 | DONE |
| AWOP-06-02-C1 | [Runner Command transactional outbox接続](./tickets/AWOP-06-02-C1-command-outbox-transaction.md) | 3 | C0、耐久Command契約 | DONE |
| AWOP-06-02-C2 | [受領Transaction失敗回復試験](./tickets/AWOP-06-02-C2-claim-failure-recovery-tests.md) | 3 | C0、C1 | DONE |

### AWOP-06-02 PR #87 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-02-R1 | [Command必須／Reservation種別排他](./tickets/AWOP-06-02-R1-pr87-review-receipt-invariants.md) | 2 | C0、C1、C2 | DONE |

### AWOP-06-02 PR #20 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-02-R2 | [PR #20 再承認と受領の直列化境界](./tickets/AWOP-06-02-R2-pr20-reapproval-claim-fence.md) | 3 | C0、C1、C2、AWOP-03-08 | DONE |

### AWOP-06-03 PR #91 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-03-R1 | [Eligibility snapshot鮮度修正](./tickets/AWOP-06-03-R1-pr91-eligibility-snapshot-freshness.md) | 3 | C0、C1、AWOP-06-04-R1 | DONE |
| AWOP-06-03-R2 | [commit後応答喪失とoperation replay修正](./tickets/AWOP-06-03-R2-pr91-operation-replay.md) | 3 | C0、C1 | DONE |
| AWOP-06-03-R3 | [同一operation同時retryのReplay収束](./tickets/AWOP-06-03-R3-pr91-operation-replay-race.md) | 2 | R2 | DONE |
| AWOP-06-03-R4 | [現main統合後Migration／Fresh DB Gate](./tickets/AWOP-06-03-R4-pr91-main-migration-integration.md) | 2 | R2、AWOP-06-04-R4 | DONE |
| AWOP-06-03-R5 | [Replay再照合とEligibility snapshot境界](./tickets/AWOP-06-03-R5-pr91-replay-eligibility-freshness.md) | 3（再レビュー追補） | R3、R4 | DONE |
| AWOP-06-03-R6 | [Task Group不正ProjectContextのAssignee provenance](./tickets/AWOP-06-03-R6-pr91-task-group-provenance.md) | 1（再レビュー追補） | AWOP-06-04-R3 | DONE |
| AWOP-06-03-R7 | [最新main統合コンフリクト解消](./tickets/AWOP-06-03-R7-pr91-main-conflict-resolution.md) | 1（PR統合追補） | R5、R6、main 40b8533 | DONE |
| AWOP-06-03-R8 | [Task Group child Replay／Eligibility error race](./tickets/AWOP-06-03-R8-pr91-child-replay-eligibility-error.md) | 2（レビュー追補） | R5、R6、R7 | DONE |

### AWOP-06-04 PR #90 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-04-R1 | [Task Assignee永続化と拒否契約修正](./tickets/AWOP-06-04-R1-pr90-task-assignee-durability.md) | 4 | C0、C1 | DONE |
| AWOP-06-04-R2 | [Reject Assignee provenance修正](./tickets/AWOP-06-04-R2-pr90-rejected-assignee-provenance.md) | 2 | R1 | DONE |
| AWOP-06-04-R3 | [不正ProjectContextのAssignee provenance修正](./tickets/AWOP-06-04-R3-pr90-invalid-project-context-provenance.md) | 1 | R2 | DONE |
| AWOP-06-04-R4 | [現main統合後Migration／Fresh DB Gate](./tickets/AWOP-06-04-R4-pr90-main-migration-integration.md) | 2 | R1、R2 | DONE |

### AWOP-06-07 PR #88 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-06-07-R1 | [受領接続／Execution Result Binding](./tickets/AWOP-06-07-R1-pr88-review-receipt-execution-binding.md) | 2 | AWOP-06-02-R1 | DONE |

## 推奨順

1. IP-08AのAWOP-08-01からAWOP-08-03でFile Map入力を作る。
2. IP-07AのAWOP-07-01からAWOP-07-03でVersion固定した機械判定を作る。
3. AWOP-06-01で両方を受領条件へ組み込み、AWOP-06-02で原子Transactionを実装する。
4. AWOP-06-03とAWOP-06-04を並行し、競争状態とTask Groupを閉じる。
5. AWOP-06-05からAWOP-06-08でQueue、WAITING、Runner固定、再開を接続する。

IP-07AとIP-08AはIP-06より先行する。IP-06から独自の競合規則やFile Map形式を追加しない。

## 領域外

- Conflict Engineの判定規則、Human Gate、CancelはIP-07で扱う。
- File Map、Task Impact、Map VersionはIP-08で扱う。
- Task実行中のWorker roleとFinalizerはIP-04で扱う。
- 受領、disabled理由、再開操作の画面ComponentはIP-09で扱う。
- 複数領域をまたぐ同時実行E2EはIP-12で扱う。
