# AWOP-08-06-C0: Task Impact Schemaと段階

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.10、13.11
- 対応AC：AC-02、AC-12、AC-15
- 親チケット：AWOP-08-06
- 依存：AWOP-08-05

## Write Scope

- `src/control-server/analysis/task-impact.ts`（新規。既存Map Node ID、Task／Repository境界、READ／WRITE、操作、変更前後の前提、Evidence／Validation参照、PLANNED／VERIFIED／BASELINE段階の副作用なしContractだけ）
- `tests/unit/awop-08-06-task-impact-stages.test.ts`（段階遷移、Version／Node参照、Path／Symbol重複禁止、未統合ImpactのRead Modelを検証する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-06-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`impact-map-contract.ts`、`supervisor-impact-draft.ts`、`conflict-input.ts`、`conflict-snapshot.ts`、Conflict Engine、Verifier／Evaluator、検証Snapshot、Baseline Map永続化、Task／Queue／Claim／Reservation mutation、Prisma Schema／Migration、API／UI、既存Test、`package.json`、共有tsconfig、Ticket statusは変更しない。既存Node／Map Version／Evidenceの型を再利用し、Artifactへ相対PathやSymbolを複製しない。Verifier／Snapshot接続、DB保存、Workflow無効化が必要になった場合はC1またはCoordinatorへ返し、追加の全体回帰Testは作成しない。

## 目的

Task Impactを既存Node ID参照とREAD／WRITE、操作、変更前後前提で表し、PLANNED・VERIFIED・BASELINEの段階を定義する。

## 対象

- [x] Task、Node ID、READ/WRITE、操作、前提を定義する
- [x] PLANNED ImpactをVersion固定する
- [x] VERIFIED／BASELINE段階を定義する
- [x] Evidence／Validation参照を持つ

## 受け入れ条件

- [x] PathやSymbolをArtifactへ重複保存しない
- [x] PLANNED／VERIFIEDを即Baselineへ反映しない
- [x] 未統合ImpactをConflict Engineで読める

## 検証

- [x] 段階遷移Unit Test

## Coordinator受入記録

2026-09-15: attempt-01のReport、Summary、実差分を確認した。変更は指定されたTask Impact Contractと専用Unit Testだけで、既存のTask／Repository／Map Version／Map Node／Evidence／Validation参照、READ／WRITE、操作、変更前後、PLANNED／VERIFIED／BASELINEを副作用なしで検証している。Path／Symbolの重複入力、Project／Repository境界、隣接しない段階遷移を拒否し、PLANNED／VERIFIEDだけをConflict用Read Modelへ投影してBASELINEを除外することを確認した。型検査、Unit Test 4件、対象Lint、差分チェックが成功しているためC0を受入可能とする。Verifier／Snapshot接続、無効化、DB WorkflowはC1の対象として残す。
