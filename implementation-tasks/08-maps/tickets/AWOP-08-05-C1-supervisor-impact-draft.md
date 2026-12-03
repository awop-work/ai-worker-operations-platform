# AWOP-08-05-C1: Supervisor Impact連携とDraft検証

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.1から13.3、13.10、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-05
- 依存：AWOP-08-05-C0、IP-04のSupervisor Adapter

## Write Scope

- `src/control-server/analysis/change-set-draft.ts`（Supervisor resultを既存Map Change Set Draftへ変換する接続だけ）
- `src/control-server/analysis/change-set-draft-ingress.ts`（既存のServer検証・保存境界へ接続する変更だけ）
- `src/control-server/analysis/change-set-draft-ingress-contract.ts`（上記接続に必要な型・Error境界だけ）
- `src/control-server/analysis/impact-map-contract.ts`（C0共有ContractをC1の型・Parserから再利用するための最小互換修正だけ）
- `src/control-server/analysis/supervisor-impact-draft.ts`（新規。関連範囲のSupervisor input／result変換が既存Moduleだけで表現できない場合だけ）
- `tests/unit/awop-08-05-impact-map-contract.test.ts`（C0共有Contractの互換境界を維持する既存Fixture修正だけ。新規テストケースは追加しない）
- `tests/unit/awop-08-05-supervisor-impact-draft.test.ts`（関連範囲、stale Version、cross-project Edge、存在しないNodeの最小Unit Testだけ）
- `tests/integration/awop-08-05-supervisor-impact-draft.test.ts`（Mock Supervisorから既存Draft保存境界までの最小Integration Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-05-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、既存Map制約、Generic Analyzer、Supervisor Adapter内部、画面／Route、既存の認可・Project Scope実装、既存Testの無関係な拡張、`package.json`、共有tsconfig、Ticket statusは変更しない。既存のMap Version／Draft保存Portを再利用し、追加Schemaや全体回帰Testが必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

関連範囲だけをSupervisorへ渡し、Node・Edge・未確認事項をChange Set Draftとして受け取り、ServerでScopeとVersionを検証する。

## 対象

- [x] Task Contract、関連Node、解析範囲、EvidenceをSupervisor inputへ固定する
- [x] Node、Edge、未確認事項をSupervisor resultとして受け取る
- [x] 関連範囲だけをContextへ選択する
- [x] 形式、権限、参照先、Map VersionをServerで検査する

## 受け入れ条件

- [x] SupervisorへMap全体や無関係Sourceを渡さない
- [x] stale Map Versionの関連付けを適用しない
- [x] cross-project Edgeと存在しないNodeを拒否する

## 検証

- [x] Mock SupervisorからChange Set DraftまでのIntegration Test
- [x] Map全体要求、stale Version、cross-project Edge否定Test

## Coordinator受入記録（2026-09-15）

Worker-1のattempt-03 Report／Summary、`_collect` 後のREVIEW状態、Control Planeの実差分とテストを突合した。C1はC0の`impact-map-contract.ts`の型・Parser・Project／Map Version／Node／Edge境界をimportして再利用し、既存のDraft保存Ingressへ接続している。Map全体・無関係SourceをContextへ含めず、stale Map Version、cross-project参照、関連範囲外または存在しないNodeをServer境界で拒否することを確認した。

Evidence：`npm run typecheck:repository-remaining -- --pretty false`、`npm run typecheck:control-plane-tests -- --pretty false`、対象Source／TestのESLint、compiled C1 Unit／Integration Test 10/10、`git diff --check`が成功。C0 Unit Test 4件はC0受入時に確認済み。実DB検証と全体回帰は本Ticketの必須AC外であり、不要な追加Testは作成していない。C0共有Contractと既存FixtureのScope拡張は互換修正に限定され、新規Testケースは追加していない。
