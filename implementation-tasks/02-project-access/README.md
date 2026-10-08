# 02 Project、認証、権限

- 対応要件：[02 Project、認証、権限](../../requirements/02-project-access.md)
- 実装計画：[IP-02 Project、認証、権限](../../implementation-plan.md#ip-02-project認証権限)
- 標準工数：60人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-02-01 | GitHub OAuthとApplication Session | 10 | AWOP-01-02、AWOP-01-03、AWOP-01-06 | [AWOP-02-01](./tickets/AWOP-02-01.md) |
| AWOP-02-02 | ProjectとMembership | 8 | AWOP-01-03、AWOP-01-04 | [AWOP-02-02](./tickets/AWOP-02-02.md) |
| AWOP-02-03 | Roleと操作権限 | 7 | AWOP-02-02 | [AWOP-02-03](./tickets/AWOP-02-03.md) |
| AWOP-02-05 | Invite lifecycle | 10 | AWOP-02-01、AWOP-02-02、AWOP-02-03 | [AWOP-02-05](./tickets/AWOP-02-05.md) |
| AWOP-02-06 | メール確認Code | 6 | AWOP-02-05 | [AWOP-02-06](./tickets/AWOP-02-06.md) |
| AWOP-02-07 | Project Scope認可 | 7 | AWOP-02-01、AWOP-02-02、AWOP-02-03、AWOP-01-04 | [AWOP-02-07](./tickets/AWOP-02-07.md) |
| AWOP-02-08 | Project退出とRole／Permission途中変更連携 | 4 | AWOP-02-07、IP-13 Action Matrix | [AWOP-02-08](./tickets/AWOP-02-08.md) |
| **合計** |  | **60** |  |  |

## Decision追補

AWOP-02-09はA-25のDecision追補であり、下表の4人日は領域の標準工数60人日に含めない。

| ID | チケット | 人日 | 主な依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-02-09 | [Service-wide Repository Ownership](./tickets/AWOP-02-09-service-wide-repository-ownership.md) | 4 | AWOP-13-20、AWOP-02-02、AWOP-02-07 | DONE |

### AWOP-02-09 PR #15 Review Follow-up

| ID | チケット | 工数 | 依存 | 対象PR | 状態 |
| --- | --- | ---: | --- | --- | --- |
| AWOP-02-09-R1 | [Canonical Identity移行・登録Audit・CI修正](./tickets/AWOP-02-09-R1-pr15-identity-migration-audit-ci.md) | 4 | AWOP-02-09 | #15 | DONE |

現行の6人日以上のTicketは親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。CANCELEDとなった旧親子Ticketは現行の作業対象に含めない。

## 分割済み子チケット

子チケットの人日は親チケットの内訳であり、領域合計へ二重計上しない。PRレビュー追補のAWOP-02-03-R1は例外として親チケットと領域の標準工数へ含めない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-02-01 | [AWOP-02-01-D0](./tickets/AWOP-02-01-D0-auth-session-boundary.md) | 1 | AWOP-01-02、AWOP-01-03、AWOP-01-06 |
| AWOP-02-01 | [AWOP-02-01-D2](./tickets/AWOP-02-01-D2-application-session.md) | 3 | AWOP-02-01-D0 |
| AWOP-02-01 | [AWOP-02-01-D3](./tickets/AWOP-02-01-D3-browser-session-security.md) | 3 | AWOP-02-01-D0、AWOP-02-01-D2 |
| AWOP-02-01 | [AWOP-02-01-D1](./tickets/AWOP-02-01-D1-github-oauth-identity.md) | 3 | AWOP-02-01-D0、AWOP-02-01-D2、AWOP-02-01-D3 |
| AWOP-02-02 | [AWOP-02-02-D0](./tickets/AWOP-02-02-D0-persistence-contract.md) | 1 | AWOP-01-03、AWOP-01-04 |
| AWOP-02-02 | [AWOP-02-02-D1](./tickets/AWOP-02-02-D1-membership-lifecycle-audit.md) | 2 | AWOP-02-02-D0、AWOP-01-17 |
| AWOP-02-02 | [AWOP-02-02-D2](./tickets/AWOP-02-02-D2-project-transaction.md) | 3 | AWOP-02-02-D1 |
| AWOP-02-02 | [AWOP-02-02-D3](./tickets/AWOP-02-02-D3-project-list-read-model.md) | 2 | AWOP-02-02-D2 |

| AWOP-02-03 | [AWOP-02-03-D0](./tickets/AWOP-02-03-D0-role-permission-contract.md) | 2 | AWOP-02-02、ADR 0007 |
| AWOP-02-03 | [AWOP-02-03-D1](./tickets/AWOP-02-03-D1-project-authorization-read.md) | 2 | AWOP-02-03-D0 |
| AWOP-02-03 | [AWOP-02-03-D2](./tickets/AWOP-02-03-D2-role-permission-mutation-audit.md) | 2 | AWOP-02-03-D1 |
| AWOP-02-03 | [AWOP-02-03-R1](./tickets/AWOP-02-03-R1-pr37-review-fixes.md) | 1 | AWOP-02-03-D1、D2、AWOP-10-16 |
| AWOP-02-03 | [AWOP-02-03-D3](./tickets/AWOP-02-03-D3-api-db-integration.md) | 1 | AWOP-02-03-D2 |

| AWOP-02-05 | [AWOP-02-05-D0](./tickets/AWOP-02-05-D0-invite-persistence-contract.md) | 2 | AWOP-02-01、AWOP-02-02、AWOP-02-03-D0、W5 Schema統合 |
| AWOP-02-05 | [AWOP-02-05-D1](./tickets/AWOP-02-05-D1-invite-lifecycle.md) | 2 | AWOP-02-05-D0、AWOP-02-03-D1、Invite Audit契約 |
| AWOP-02-05 | [AWOP-02-05-D2](./tickets/AWOP-02-05-D2-invite-acceptance-transaction.md) | 3 | AWOP-02-05-D1、AWOP-02-03認可／Membership、AWOP-02-06検証Port |
| AWOP-02-05 | [AWOP-02-05-D3](./tickets/AWOP-02-05-D3-invite-api-db-integration.md) | 3 | AWOP-02-05-D2、API／Audit契約、W5共有登録 |
| AWOP-02-06 | [AWOP-02-06-D0](./tickets/AWOP-02-06-D0-confirmation-code-persistence-contract.md) | 2 | AWOP-02-05-D0、共有Schema統合、確認Code設計Gate |
| AWOP-02-06 | [AWOP-02-06-D1](./tickets/AWOP-02-06-D1-confirmation-code-lifecycle.md) | 2 | AWOP-02-06-D0、試行／再発行上限、Audit分類 |
| AWOP-02-06 | [AWOP-02-06-D2](./tickets/AWOP-02-06-D2-verification-db-integration.md) | 2 | AWOP-02-06-D1、AWOP-02-01、AWOP-02-05-D0、AWOP-09-10 |
| AWOP-02-07 | [AWOP-02-07-D0](./tickets/AWOP-02-07-D0-project-scope-contract.md) | 1 | AWOP-01-04、AWOP-02-03-D0 |
| AWOP-02-07 | [AWOP-02-07-D1](./tickets/AWOP-02-07-D1-browser-project-scope.md) | 2 | AWOP-02-07-D0、AWOP-02-01、AWOP-02-02、AWOP-02-03-D1 |
| AWOP-02-07 | [AWOP-02-07-D2](./tickets/AWOP-02-07-D2-runner-project-scope.md) | 2 | AWOP-02-07-D0、D1、Runner Principal／Binding契約 |
| AWOP-02-07 | [AWOP-02-07-D3](./tickets/AWOP-02-07-D3-queue-artifact-integration.md) | 2 | AWOP-02-07-D0〜D2、AWOP-06／09契約 |
| AWOP-02-07 | [AWOP-02-07-R1](./tickets/AWOP-02-07-R1-pr92-authorized-context-dataflow.md) | 2 | D3、PR #92レビュー指摘 |
| AWOP-02-07 | [AWOP-02-07-R2](./tickets/AWOP-02-07-R2-pr92-current-main-integration.md) | 2 | R1、AWOP-06-03、AWOP-06-04、PR #92再レビュー指摘 |

## PRレビュー追補

親Ticketの標準工数へ二重計上しないPRレビュー修正Follow-upを管理する。#3のproduction composition／CI／WAITING連携境界の修正は、Write Scopeを分けたFollow-upで管理する。

| 親 | Follow-up | 人日 | 対象PR | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-02-08 | [AWOP-02-08-R1](./tickets/AWOP-02-08-R1-pr3-production-composition.md) | 5 | #3 | DONE |
| AWOP-02-08 | [AWOP-02-08-R2](./tickets/AWOP-02-08-R2-pr3-ci-web-build-module-resolution.md) | 1 | #3 | DONE |
| AWOP-02-08 | [AWOP-02-08-R3](./tickets/AWOP-02-08-R3-pr3-waiting-controller-boundary.md) | 5 | #3 | DONE |
| AWOP-02-08 | [AWOP-02-08-R4](./tickets/AWOP-02-08-R4-pr3-ci-production-db-gate.md) | 2 | #3 | DONE |

## 推奨順

1. AWOP-02-01-D0→D2→D3→D1の順で進め、AWOP-02-02とは並行できる。
2. ProjectとMembershipの確定後にAWOP-02-03を進める。
3. W6ではAWOP-02-05をD0→D1→D2→D3、AWOP-02-07をD0→D1／D2→D3で進める。各子の共有契約が未受入なら開始しない。
4. AWOP-02-06はW7でD0→D1→D2の順に進め、Verification PortをAWOP-02-05-D2へ接続する。暗号、試行上限、Audit分類は先行Gateとする。
5. IP-13のAction Matrix確定後にAWOP-02-08を結合する。

旧Work Area／Capability親子TicketはCANCELEDとし、各Ticket本文の状態欄に履歴を残す。

## 領域外

- 招待メール送信Adapterと画面Componentは領域09で扱う。
- Runner processとOperation Journalは領域05、Task状態変更は領域04で扱う。
- Mapは領域08、Human GateとCancelは領域07、横断E2Eは領域12で扱う。

## AWOP-02-10: 作業計画見直しの追加Role廃止

利用者の2026-10-01決定により、TASK_PLANNERの追加付与を廃止する。既存Requestの本人による計画見直しから追加Role条件を除き、REQUEST_CREATORとContract再承認、他人／Projectの境界は維持する。担当Task専用の新しい見直し経路はAWOP-02-11へ分離する。

- [親Ticket](./tickets/AWOP-02-10-remove-task-planner-role.md)：DONE
- [C0 要件改訂](./tickets/AWOP-02-10-C0-remove-task-planner.md)：DONE、仕様Repository
- [C1 認可・永続Role](./tickets/AWOP-02-10-C1-remove-task-planner.md)：DONE、Control Plane
- [C2 設定画面](./tickets/AWOP-02-10-C2-remove-task-planner.md)：DONE、Web
- [R1 CI Fixture整合](./tickets/AWOP-02-10-R1-pr123-ci-fixture-alignment.md)：DONE、Control Plane。既存2ファイルの関連22件が成功。PR #123の修正後通常CI・必須DB Gateが成功。

Runtimeはdevelop統合対象。既存Group Branchの共有Worktreeを再利用し、未Commitの起動修正とR4／R5差分は保持する。新規外部操作、Commit／Push／PRは今回の割当に含めない。

[AWOP-02-11 担当Taskを指定した計画見直し](./tickets/AWOP-02-11-task-scoped-plan-revision.md)は2026-10-07の利用者完了確認によりDONEへ同期した。

### 作成者Role固定

[AWOP-02-12](./tickets/AWOP-02-12-project-creator-role-lock.md) DONE。APIで作成者の降格を拒否し、Webで編集を無効化する。専用DB・API・UI検証を確認済み。

## 完了状態の同期（2026-10-07）

利用者の完了確認により、AWOP-02-11をDONEへ同期した。過去の日付付き未完了記録は当時の履歴であり、現在の残作業として扱わない。
