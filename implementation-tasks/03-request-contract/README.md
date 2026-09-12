# 03 RequestとTask Contract

- 対応要件：[03 用語、Request、Task Contract](../../requirements/03-request-contract.md)
- 実装計画：[IP-03 RequestとTask Contract](../../implementation-plan.md#ip-03-requestとtask-contract)
- 標準工数：45人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-03-01 | Request状態と非公開Conversation | 7 | AWOP-01-03、AWOP-01-04、AWOP-02-07 | [AWOP-03-01](./tickets/AWOP-03-01.md) |
| AWOP-03-02 | Requester Runner向けSupervisor契約 | 5 | AWOP-01-02、AWOP-02-01、AWOP-02-07 | [AWOP-03-02](./tickets/AWOP-03-02.md) |
| AWOP-03-03 | ClarifyingとContract Draft | 7 | AWOP-03-01、AWOP-03-02 | [AWOP-03-03](./tickets/AWOP-03-03.md) |
| ~~AWOP-03-04~~ | Task Contract必須Schema | 7 | AWOP-01-03、AWOP-02-02 | ~~[AWOP-03-04](./tickets/AWOP-03-04.md)~~ |
| AWOP-03-05 | 不可変VersionとApproval | 7 | AWOP-03-01、AWOP-03-04、AWOP-02-07 | [AWOP-03-05](./tickets/AWOP-03-05.md) |
| AWOP-03-06 | Contract、Plan、Task範囲包含検査 | 5 | AWOP-03-04、AWOP-03-05 | [AWOP-03-06](./tickets/AWOP-03-06.md) |
| AWOP-03-07 | 承認後の公開Projection | 4 | AWOP-03-05、AWOP-02-07 | [AWOP-03-07](./tickets/AWOP-03-07.md) |
| AWOP-03-08 | 再承認とWAITING連携 | 3 | AWOP-03-05、AWOP-03-06、AWOP-04-01 | [AWOP-03-08](./tickets/AWOP-03-08.md) |
| **合計** |  | **45** |  |  |

6人日以上のAWOP-03-01、AWOP-03-03、AWOP-03-04、AWOP-03-05は親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## 推奨順

1. AWOP-03-01、AWOP-03-02、AWOP-03-04は完了済み。
2. AWOP-03-03を進める。AWOP-03-05も完了済み。
3. AWOP-03-05完了済みのため、AWOP-03-06とAWOP-03-07を進める。
4. 領域04のTask状態契約が固定された後にAWOP-03-08を結合する。

## 着手状況（2026-09-13）

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-03-06 | IN_PROGRESS | `coordination/awop-03-06-03-07-04-02` | worker-1 |
| AWOP-03-07 | IN_PROGRESS | `coordination/awop-03-06-03-07-04-02` | worker-2 |

## PRレビュー追補

親Ticketの標準工数へ二重計上しないPRレビュー修正Follow-upを管理する。#4のDB／API Integration Gate不足と、Contract Version追加／Approvalの競合は別Follow-upへ分離し、#5のrestore generation fallbackはSupervisor契約へ分離する。

| 親 | Follow-up | 人日 | 対象PR | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-03-05 | [AWOP-03-05-R1](./tickets/AWOP-03-05-R1-pr4-db-api-integration.md) | 4 | #4 | DONE |
| AWOP-03-02 | [AWOP-03-02-R1](./tickets/AWOP-03-02-R1-pr5-restore-generation.md) | 3 | #5 | DONE |
| AWOP-03-05 | [AWOP-03-05-R2](./tickets/AWOP-03-05-R2-pr4-ci-db-integration-gate.md) | 1 | #4 | DONE |
| AWOP-03-05 | [AWOP-03-05-R3](./tickets/AWOP-03-05-R3-pr4-version-approval-serialization.md) | 4 | #4 | DONE |
| AWOP-03-02 | [AWOP-03-02-R2](./tickets/AWOP-03-02-R2-pr5-result-reauthorization-and-clarify-contract.md) | 3 | #5 | DONE |

## 領域外

- Supervisor、Worker、Task状態機械は領域04で扱い、Runner processとOperation Journalは領域05で扱う。
- Mapは領域08、Human GateとCancelは領域07、画面Componentは領域09で扱う。
- 横断E2EとRelease Evidenceは領域12で扱う。
