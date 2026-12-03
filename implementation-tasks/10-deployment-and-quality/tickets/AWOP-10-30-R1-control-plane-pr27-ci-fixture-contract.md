# AWOP-10-30-R1: Control Plane PR #27 CIのWorker Result Fixture整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連親チケット：AWOP-10-30
- 関連Ticket：AWOP-10-30-C0、AWOP-04-05-D0、AWOP-04-05-D1、AWOP-04-05-D2
- 依存：AWOP-10-30-C0、AWOP-04-05-D0〜D2、PR #27のCI失敗
- Execution Repository：`awop-control-plane`

## 元PR Snapshot

- PR：awop-control-plane #27
- Base：`main`
- Source branch：`coordination/awop-implementation-maintainability-20260914`
- Review対象Head：`6baadc76cb1777b264b72be8952e54741e025e27`
- CI run：`34920871812`

## 目的

PR #27のCIで失敗しているAWOP-04-05 Worker Resultの既存Unit／Integration Testを、契約の保証を弱めずに現行時刻でも安定して実行できる状態へ戻す。失敗原因は固定された過去時刻のLeaseを、Result側のCommand再検証が現在時刻で評価して期限切れになることとして再現・確認する。今回の最小Test整理で削除したTestを戻したり、機能保証Testを削除したりしない。

## Write Scope

- `tests/unit/awop-04-05-d1-implementation-result-proposals.test.ts`
- `tests/integration/awop-04-05/worker-contract.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-30-R1/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/`、`prisma/`、Migration、公開Contract実装、`package.json`、Test runner設定、他TicketのTest、正式Ticket本文は変更しない。固定時刻を未来へ移すだけの無期限依存、Lease期限検証を弱める実装変更、Assertionの削除・期待値の緩和、Skip／Todo追加、新規Test追加は禁止する。Write Scope外の製品契約変更が必要と判明した場合は、その変更を混ぜずにReportへ返す。

## 対象

- [x] PR #27 HeadでCI失敗を対象Testへ絞って再現し、Lease期限切れによる失敗経路を確認する
- [x] Command発行時刻とResult検証時刻の意味を保った、決定的な既存Fixtureへ最小修正する
- [x] 正常Result、Scope境界、Validation／Completion、Stop／Task Proposal、古いExecution拒否の既存保証を維持する
- [x] Lease期限切れを拒否する否定系の意味とエラー分類を弱めず、現在時刻に依存しない形へ整える

## 対象外

- Product Source、Schema、Migration、公開API、認可、Persistence、Concurrency、Recoveryの挙動変更
- AWOP-04-05の機能保証Test削除、Assertion弱体化、Skip／Todo追加、Test追加
- PR #27に含まれるAWOP-10-30-C0の削除差分の書換え
- AWOP-04-03関連PR #18、仕様Repositoryの別Ticket、専用DB／外部環境操作

## 受け入れ条件

- [x] CI run `34920871812`で失敗した既存AWOP-04-05 Testが、現在時刻に依存せず非Skipで成功する
- [x] 正常Resultの受入と、Scope／Validation／Completion／Proposal／Stale拒否の既存期待値が維持される
- [x] Lease期限切れの否定系を含む契約境界を緩める変更がない
- [x] Testの削除・追加・Skip／Todo追加・Assertion弱体化がない
- [x] `npm run check`相当のPR CIが成功する
- [x] Write Scope外の差分がなく、`git diff --check`が成功する

## 検証

- PR CIで失敗した既存Unit／Integration Testの直接実行
- `npm run check`（DB IntegrationなしのPR CIと同じ入口）
- `git diff --check`
- 変更Path、Test登録、Assertion、Lease期限否定系の差分監査

## Coordinator実行記録

- Group：AWOP-10-30
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- 修正は既存control-plane PR #27のHeadへ追加し、CI成功後に同PRをマージする。AWOP-04-03のPR #18は対象外とする。

## Coordinator受入記録（2026-09-15）

- Worker-1のattempt-01 Report／Summaryと実差分を突合した。変更はWrite Scope内の2 Fixtureだけで、各テストに決定的なDate mockを追加した18行に限定される。契約実装、Assertion、Test削除・追加、Skip／Todo、Product Source、Schema、Migration、設定の変更はない。
- 対象Testは10/10成功（skip 0、todo 0）、`npm run typecheck`、`npm run test`（859件、fail 0）、`git diff --check`が成功した。Workerローカルの`npm run check`はNext.js依存解決エラーでbuild:webまで完走しなかったが、これはCI環境で再確認する未確認事項として残した。
- PR #27の修正後Head `d661fdcbfaee028bef76cc1fcf94205f8a5491a3`、Base `main`、競合なしを確認した。CI run `34921918770`で通常チェックと全必須Database integration gateが成功したため、最終CI Gateを満たした。
