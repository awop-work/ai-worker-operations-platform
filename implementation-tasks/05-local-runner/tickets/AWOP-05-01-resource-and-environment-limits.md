# AWOP-05-01-P4: Resource制限と環境変数allowlist

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-01
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 依存：AWOP-13-04

## 目的

Task processへCPU、Memory、File Descriptor、実行時間、環境変数の制限を適用できるか確認し、制限不能なRunnerを受領不可にする。

## 対象

- [x] CPU、Memory、File Descriptor、実行時間の上限を適用する方式を試験する
- [x] 環境変数allowlistを適用し、未許可値を子processへ渡さないことを確認する
- [x] 上限超過、測定不能、制限不能時の終了状態とdisabled理由を記録する

## 対象外

- Runner常駐管理、Heartbeat、Lease
- Resource容量の本番基準値決定
- 全体のCapacity Testと公開判定E2E

## 受け入れ条件

- [x] CPU、Memory、File Descriptor、実行時間の各制限を試験で検査できる
- [x] 未許可環境変数とCredential値をTask processへ渡さない
- [x] 制限probeが失敗したRunnerではImplementation Taskを開始しない判定ができる
- [x] OSや権限により測定できない値を成功扱いにしない

## 検証

- [x] Unit Test：Policy入力、環境変数allowlist、disabled判定
- [x] Integration Test：実macOS上のResource制限probe
- [x] 否定系：CPU超過、Memory超過、File Descriptor超過、制限外環境変数

## 実装メモ

AWOP-13-04で確認済みのCPU／File Descriptor境界を再利用する。Memoryは現行macOS上で`taskpolicy -m`による短時間の基準／超過Probeを追加したが、具体的な容量値、対応Node.js版・macOS版、権限行列、Production CapacityはB-08または後続Capacity Testで確認する。

## Coordinator Review

Worker-1の実装はResource結果を`APPLIED`、`MEASURED`、`UNAVAILABLE`、`RELEASE_BLOCKER`へ分け、未確認結果を`DISABLED`へ倒すfail-closed判定、環境変数allowlist、短時間のCPU／File Descriptor／実行時間probeを追加した。報告時点のUnit 6件、Integration 2件、Spike、対象Lint、`git diff --check`は成功していたが、AWOP-10-14の移行中に発生したP1 Import断絶は互換Wrapperと`npm run build:spikes`のBuild順序で解消し、Attempt-2をCoordinatorが再検証して内部Taskを受入した。現macOSではMemory制限が`UNAVAILABLE`でStandalone結果が`DISABLED`となり、CPU／Memory／File Descriptor／実行時間の全制限確認という正式ACを満たさないため、P4は`BLOCKED`とする。Memory enforcement EvidenceはP5 ADR／AWOP-05-08へ引き継ぐ。

P4を未完了のまま放置しないため、`w2-awop-05-01-p4-memory-enforcement-evidence` を追補Dispatchした。短時間・少量の一時processで利用可能なmacOS Memory enforcement方式を検証し、証明できない場合も`UNAVAILABLE`／`RELEASE_BLOCKER`／`DISABLED`を維持して、解除に必要なOS・権限・配布条件をSummaryへ具体化する。追補Evidenceが揃うまで正式P4の状態は`BLOCKED`とする。

追補attempt 1の実差分、Summary、9件のP4 Unit／Integration Test、`npm run build:spikes`、`npm run typecheck:spikes`、`npm run build:repository-remaining`、`npm run typecheck:repository-remaining`、Spike全体回帰、対象Lint、`git diff --check`を確認し、内部Taskを受入した。現行macOSでは`taskpolicy -m`配下の16MiB基準Workloadが完了し、80MiB超過Workloadが`SIGKILL`で終了したため、現行ホストのMemoryは`APPLIED`となる。ただし証跡はNode.js 22.12.0で取得され、Repositoryのengine（Node.js `>=24.14.0 <25`、npm `>=11.9.0 <12`）外である。対応Node.js版・対応macOS版・権限行列・Production Capacityの再実行が未確認のため、P4の正式受け入れ条件は未充足、状態は`BLOCKED`のままとする。Probe内のRunner `ENABLED`は当該Resource Spikeの現行ホスト結果に限り、Production Runnerの有効化を意味しない。

対応runtime再検証attempt 1のReport、Summary、変更なしの実差分を確認し、内部Taskを受入した。既存のNode.js 24.18.0／npm 11.16.0（Repository engine適合）でP4のBuild、Typecheck、9件のUnit／Integration Test、短時間Memory Spikeを再実行し、Memoryを含む全5 Checkの`APPLIED`、Outcome `PASS`、Memory超過Workloadの停止を確認した。現行macOS・現User権限でのP4正式受け入れ条件を満たすため状態を`DONE`とする。別macOS版、別権限、長時間挙動、Production Capacity、P2／P3およびGlobal Safety Gateは本Ticketの完了範囲外であり、Production Runnerの有効化を意味しない。
