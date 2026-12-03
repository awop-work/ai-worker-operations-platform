# AWOP-08-07-C0: Remote統合後の増分範囲とAnalyzer

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.5、13.12
- 対応AC：AC-09、AC-12、AC-14
- 親チケット：AWOP-08-07
- 依存：AWOP-08-06、IP-04のIntegration EvidenceとGit内容照合

## Write Scope

- `src/control-server/analysis/incremental-analysis.ts`（新規。検証済みRemote Integration Evidenceを受け、既存Generic Analyzerへ増分解析を委譲し、変更Fileと確認済み周辺Nodeの解析範囲だけを返す境界）
- `tests/unit/awop-08-07-c0-incremental-analysis.test.ts`（Remote統合確認前の拒否、変更File／確認済み周辺Nodeへの限定、全体再生成をしないことを検証する最小Unit Testだけ）
- `tests/integration/awop-08-07-c0-incremental-analysis.test.ts`（local Git fixtureで基準CommitからRemote Commitまでの差分と増分解析範囲を確認する最小Integration Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-07-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`generic-analyzer*.ts`、`TaskImpact`／Verified Impact、Map Schema／Migration／Persistence、Baseline Map適用、Finalizer／Remote統合確認、IP-04のIntegration Evidence保存・Git内容照合、C1、API／UI、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。新しい共通Contractや広い回帰Testを追加せず、既存の`TaskImpactRemoteIntegrationEvidence`とGeneric Analyzerを再利用する。上記Scope外の接続が必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Remote基準Branch統合後のGit差分から、変更Fileと確認済みEdgeで接続する周辺Nodeだけを選びGeneric Analyzerを増分実行する。

## 対象

- [x] Integration Evidenceと確認時Remote Commitを入力にする
- [x] 基準CommitからRemote CommitまでのGit差分を取得する
- [x] 変更Fileと確認済み周辺Nodeを選択する
- [x] Generic Analyzerを増分実行する

## 受け入れ条件

- [x] Remote統合確認前に解析適用へ進めない
- [x] 通常再解析範囲を変更Fileと確認済み周辺Nodeへ限定する
- [x] Map全体の通常再生成を行わない

## 検証

- [x] 対象範囲選択Unit Test
- [x] local Git fixture Integration Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-08-06の親／C0／C1は`DONE`で、`TaskImpactRemoteIntegrationEvidence`（`CONFIRMED`、Repository、基準Branch、確認時Remote Commit、統合Commit、統合方法、content digest）の入力契約を利用できる。
- IP-04全体とAWOP-04-11は未完了だが、Ticket規約の固定済みContractによる先行開始として、C0は上記の検証済み入力を受ける範囲に限る。IP-04のEvidence保存やGit内容照合が完了したとは扱わず、C0の受入記録にもその完了を記載しない。
- C0はRemote統合確認前に解析を実行せず、既存Generic Analyzerの`INCREMENTAL`結果から変更Fileと入力で確認済みの周辺Nodeだけを選択する。Baseline更新、IP-04のEvidence保存・Git内容再照合、全体Map再生成はC1／後続Ticketの責務である。

## Coordinator受入記録（2026-09-15）

- [x] Attempt-01のReportとSummaryを回収し、`_collect AWOP-08-07-C0`を実行した
- [x] 実差分が`incremental-analysis.ts`とC0固有Unit／Integration Testの3ファイルに限定され、Generic Analyzer本体、Map適用、Schema／Migration、IP-04保存処理を変更していないことを確認した
- [x] Coordinator側でC0固有Test 5件を実行し、5件成功・skipなしを確認した
- [x] Worker報告のScoped ESLint／差分検査成功を確認した。Repository-wide Typecheckの既存`conflict-review-trigger.ts` TS2554はC0 Scope外として記録し、C0の型検査を阻害しないことを確認した
