# AWOP-09-19-C24: 初期解析DraftのTaskなし確定とEvidence保存

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.9、13.11、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 対応AC：REQ-08-13.8、AWOP-09-19-C20
- 親：AWOP-09-19
- 依存：AWOP-09-19-C23、AWOP-09-19-C18、AWOP-09-19-C19
- 所有Repository：`awop-control-plane`

## 目的

通常Taskがない新規Projectの初期解析Draftを、Project Adminが確認してBaseline Mapへ確定できるようにする。

## Write Scope

- `prisma/models/map-artifact-audit.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/`
- `src/control-server/analysis/`
- `src/control-server/persistence/`
- `src/control-server/workflow/integration-confirmation-production-composition.ts`
- `src/app/api/projects/[projectId]/baseline-analysis/`
- `src/app/api/projects/[projectId]/baseline-drafts/`
- `src/app/api/projects/[projectId]/maps/`
- `tests/baseline-analysis-api/`
- `tests/integration/baseline-analysis-api/`
- `tests/integration/prisma-baseline.test.ts`
- `tests/project-maps/`
- `tests/integration/project-maps/`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`

## 対象

- [x] C23のTaskなし初期解析Correlationに紐づくDraftをProject Adminが確定する
- [x] 初期解析EvidenceをProject・Repository・Map Versionに結び付け、通常Taskを作成しない
- [x] 既存のTask所有Evidenceの参照・制約・表示を保つ
- [x] Map読取APIで確定済みVersionと初期解析Evidenceを表示できる

## 対象外

- 通常Task、Execution、Artifact由来Evidenceの意味や所有者の変更
- 初期解析結果の自動確定、Project Admin以外への確定権限付与
- Browser UIの変更（C20で行う）

## 受け入れ条件

- [x] 通常TaskがないProjectで、提出済み初期解析DraftをProject Adminが確定すると、Baseline Map VersionとEvidenceが同一Transactionで永続化される
- [x] 初期解析Evidenceは同ProjectのRepository・Map Versionへだけ関連し、合成Task IDや通常Taskの作成を必要としない
- [x] Task所有Evidenceは引き続き実在する同ProjectのTaskを参照し、Taskを持たない値を他のEvidence種別で受け入れない
- [x] 確定済みMapの読取でVersion・Node・Relation・Evidenceを確認でき、Project越境や未確認Evidenceの漏洩がない
- [x] Viewer／Member／未認証、未提出Draft、古いVersion、二重確定、Repository不一致を拒否し、失敗時にMap VersionやEvidenceを部分保存しない
- [x] Migration、Schema、専用PostgreSQL Integration Test、関連Unit／Route Test、Typecheck、Lint、差分checkが通る

## 検証

- [x] Project AdminによるTaskなしDraft確定からMap読取までの専用PostgreSQL Integration Test
- [x] Task所有EvidenceのFKと初期解析EvidenceのProject／Repository／Version境界を確認する
- [x] 権限拒否、Version競合、二重確定、Transaction Rollbackを確認する
- [x] Typecheck、対象Lint、関連Test、`git diff --check`

## 実装メモ

C23 attempt-03で初期解析のTaskなしCorrelation、Draft保存・編集・提出は実装されたが、既存EvidenceはTaskを必須とするため、TaskなしDraftのAdmin Confirmは変更前に安全停止する。EvidenceのTask所有境界と初期解析のProject所有境界をMigrationと永続化で区別する。C23との同時編集を避ける。Group Branchは`coordination/awop-09-19-ui-review-followup`。専用PostgreSQL Gateは受入前に実行する。

## Dispatch準備

C23／C18／C19はDONE。C23のControl Plane Group Branch commit `044bcc1`でTaskなしCorrelation、Draft保存・提出・再開が固定され、C24は同じGroup Branchで確定とEvidence境界を続ける。Control Planeに別のActive attemptはなく、並行C26はRunner所有でWrite Scopeが重ならない。C19のMap読取Routeと専用DB TestのCompile／CI Gate登録も実装対象なのでWrite Scopeへ追加した。専用`awop_test`はCoordinator受入前に利用可能で、WorkerのDB profileは必須としない。未決定Decision・外部接続はなく、worker-1／3がIDLEのため`none`／`control-plane`でREADY。

## Coordinator Review

- attempt-01のReportはTask所有Evidenceのnullable `taskId`型整合のため既存WorkflowのCompositionも変更し、Migration検証用の既存Prisma Baseline Testも更新した。両方の具体PathをWrite Scopeへ追加して回収する。専用PostgreSQL Gateは未実行のため、回収後も受入前に検証する。
- attempt-01を`partial`として回収した。Control Plane Group Branchは開始commit `044bcc1`のままで、Reportにcommit SHAやRuntime Root外のPatch Artifactがなく実差分をReviewできない。報告されたC24変更をGroup BranchへcommitしてSHAを提出するよう依頼する。専用PostgreSQL Gateはcommit後のSnapshotでCoordinatorが実行し、失敗すれば同Ticketで修正する。
- attempt-02の12 Path commit `baaaf2382d23fe5b53522134169bbe73463af17b`をReviewした。差分check、独立WorktreeでのPrisma Client生成・Test build、専用`awop_test` PostgreSQL Gate（1 passed、0 skipped）、Draft Route／Map readの関連Compiled Test（10 passed）が成功した。残る受入条件のViewer／未認証、未提出Draft、Repository不一致、Task所有EvidenceのFK、Project／Map Version越境について、既存Testの具体的な裏付けをWorkerに整理してもらい、不足する否定系のみ補強する。Ticketは受入前の`IN_PROGRESS`を維持する。
- attempt-03 commit `ef652a79c5870d40405314108a53060b1ebec09d`は否定系Testの3 Pathだけを追加した。`044bcc1..ef652a7`の実差分はScope内13 Pathで`git diff --check`成功。独立Worktreeの同commitでTest build、専用`awop_test` PostgreSQL Gate（1 passed、0 failed、0 skipped）、Draft Route／Map read Compiled Test（11 passed）を再確認した。未提出Draft・Repository不一致・Task FK・Viewer／未認証・Project／Map Version越境と既存のMember・Version競合・二重確定・RollbackのEvidenceを確認して受入可能と判断した。
