# Rust移植の受入と引き継ぎ

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T03:29:52Z

## 実行結果

当初の移植漏れ9項目、条件付き互換性差、対象環境の配布を受け入れた。通常の受領・再開、判断待ちへの回答と通知、Checkpoint、Worktree、統合確認は記録済みの試験結果を利用した。Workflow命令は既存の試験専用経路で照合し、タスク付き初期解析は旧版の通常入口でも拒否することを確認した。旧版にあるFinalizer復旧と初期解析の再送は既存の局所HTTPS・実DB試験と必須CIを根拠とした。[項目別の検証範囲](../08/20261208T103538Z-coordinator-g1-release-evidence-by-path.md) [最終配布版との照合](./20261209T032547Z-rust-migration-acceptance-audit-coordinator.md)

| 引き継ぐ対象 | 基準 |
| --- | --- |
| Staging Control Plane | `746520c3c332`。直前のRust版 `f9c1ecf18dc5` の実行ファイルもVPSに保管されている |
| macOS Runner | `9493804fc218` から作った公証済み0.2.8。このMacに導入してStagingへ接続済み。直前の0.2.7を保持 |
| Protocol | 稼働するRust本体とWebの固定先は `c0fc610e8af8`。旧比較器を撤去した `5c16a584620a` で契約のダイジェストは一致 |
| Web | Staging `68adf446fa8f` |
| 中央の配布・運用手順 | `03311bdb2e9f` |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- Rust移植計画のG1、G2と完了チェック

## 検証

- M0の機能台帳と公開入口、Protocolの生成・適合検査、既存の認証・永続化・復旧の試験を、最終版の必須CIと配布記録に照合した。StagingへのRust切替では受付再開とHTTP 200を記録し、稼働版と直前版の保管を最終照合した。[機能台帳](../../../../research/migrations/rust/feature-inventory.md) [配布記録](../../tickets/10-deployment-and-quality/AWOP-10-02-C0/20261209T032047Z-coordinator-rust-retirement-staging-release.md)
- MacのRunnerは既存の登録を引き継ぎ、配布後にStagingへ接続した。RunnerのCIはWorktreeと状態・外部操作の復旧を含む。解析器本体のblobと `CodeGraphSnapshot v1` の型定義は移動前後で一致した。[Runner配布記録](../../tickets/05-local-runner/AWOP-05-10-C0/20261209T030837Z-coordinator-runner-028-staging-release.md) [互換行列](../../../../research/migrations/rust/compatibility-matrix.md)

## Findings

- 利用者決定により、CIは旧版11分44秒、最終Rust版35分38秒の成功実績を採用し、同条件でのCI全体比較を完了条件から外した。実行機・対象ジョブ・初期キャッシュの条件がそろっていないため、数値は各実行の所要時間として扱う。
- 一般Taskの通常実行、その実行で復旧対象を用意するFinalizerのStaging実機試験、実行中Codexの切断連動停止、失敗済み初回解析の再実行UIは第2フェーズ。実S3の復元は利用者指定どおり今回の受入範囲から除外した。

## Follow-up

- 後続の静的解析計画は上表のReleaseとProtocol契約を基準にする。
