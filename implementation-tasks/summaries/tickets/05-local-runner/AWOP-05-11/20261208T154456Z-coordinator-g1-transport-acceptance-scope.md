# 既存の試験専用TransportをG1の受入条件に照合

- Task: AWOP-05-11
- Worker: coordinator
- Attempt: 既存証拠と移行計画の照合
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-08T15:44:56Z

## 実行結果

Rust移行計画10章と11.2節（文書SHA-256の先頭 `6e4352ca49a1`）を確認した。一般Taskの受領、Lease照会、結果返送、取消し、再接続の移植互換性はAWOP-05-11の既存試験専用経路と隔離試験で評価する。新たなStaging用の試験経路を作成する必要はない。旧新4構成での認証付きTransportの結果と、対象の配布元に残る検証を再利用する。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 対象は、移行計画のG1完了条件、11.2節、旧新4構成のHTTPSおよび実DBの既存証拠。追加のCI、Staging操作、試験用タスクの投入は行っていない。 [4構成の結果](../../../../../research/migrations/rust/compatibility-matrix.md#control-plane-と-runner-の混在検証)
- MacからStagingへのControl Plane `f9c1ecf` の切替と受付再開は完了している。待機項目は切替前後とも0件。 [配布記録](../../04-workflow/AWOP-04-13-C1/20261208T123002Z-coordinator-staging-explore-rejection-cutover.md)

## Findings

- 以前の調査では、試験専用Transportの5操作を署名済みRunnerと実Stagingで実行することを残件に数えていた。移植の互換性は上記の計画どおり既存の試験専用経路と隔離試験で判定する。配布版での通常経路の受入は引き続き確認する。
- 一般Task実行、実行中Codexの切断時停止、一般Taskから生まれるFinalizerの実機復旧は第2フェーズ。

## Follow-up

- G1では、対象のある切替で受理済みの待機項目が保持されること、配布済み変更の追跡、CI全体の同条件比較を確認する。対象のない状態で実Stagingを繰り返し切り替えない。
