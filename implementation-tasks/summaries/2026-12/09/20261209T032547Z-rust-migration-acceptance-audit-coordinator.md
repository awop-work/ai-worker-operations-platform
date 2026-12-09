# Rust移植の配布後照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-09T03:25:47Z

## 実行結果

旧集計9件と条件付き互換性差は、項目別の既存試験と配布後の記録を照合した。最終版のControl Plane CIでは、Scope停止とLease解放、同時受領、復旧時のFinalizer結果照合、Repository付きProject作成を確認した。Runner CIでは、受領時の準備状態、同意済みWorktreeの照合、Checkpoint、保存済み初期解析結果の再送を確認した。実行中Codexの切断連動停止と、一般Taskから復旧対象を作るFinalizerの通し試験は、利用者決定どおり第2フェーズで扱う。[9項目の検証範囲](../08/20261208T103538Z-coordinator-g1-release-evidence-by-path.md) [条件付き2項目の照合](../08/20261208T023941Z-coordinator-g1-g2-current-evidence.md) [Control Plane CI](https://github.com/awop-work/awop-control-plane/actions/runs/48214605851) [Runner CI](https://github.com/awop-work/awop-runner/actions/runs/48212637445)

| 受入対象 | 配布版と照合結果 |
| --- | --- |
| Control Plane | Staging `746520c`。旧TypeScript製品ソースと旧DBゲートを撤去した版。直前の稼働版 `f9c1ecf` と移行SQLに差分がなく、適用0件、受付再開、HTTP 200を記録済み |
| Runner | このMacの公証済み0.2.8、ソース `9493804`。旧常駐実装を撤去し、TS／JS解析器とSwiftのOS連携を保持。切替後のStaging接続を確認済み |
| ProtocolとWeb | Protocol `5c16a58` は旧比較器を撤去した版。Control Plane、RunnerのRust本体、Staging Web `68adf446` の依存は `c0fc610`。Schemaのダイジェストは撤去前後で一致 |
| 中央 | `03311bd`。旧TypeScriptの運用ツールを削除し、現行の配布試験6ファイルを維持。この版の手順でStagingへ配布済み |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- `docs/migrations/rust/feature-inventory.md`

## 検証

- 取り込み先4件のコミットと、成功した必須CIのtreeを照合した。Control PlaneとRunnerのCI記録では、上記の対象試験に成功行がある。[配布記録](../../tickets/10-deployment-and-quality/AWOP-10-02-C0/20261209T032047Z-coordinator-rust-retirement-staging-release.md)
- Runner 0.2.7と0.2.8で解析器本体のGit blobが一致した。起動するbridgeの変更はimport先の移動。解析器のコンパイル時に使うProtocol `11c5bc6` の `CodeGraphSnapshot` 定義は、本体が参照する `c0fc610` と同じ内容だった。
- 成功したControl Plane CIの全体時間とジョブ実行時間合計を、同じ集計方法で取得した。旧版#160は11分44秒・11分37秒、移植途中#182は19分15秒・19分05秒、最終版#184は35分38秒・34分25秒。#184のRustジョブでは整形・契約・リリースビルドが20分02秒、固定Runnerのビルドと梱包が10分35秒だった。[#160のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44929772555) [#182のCI](https://github.com/awop-work/awop-control-plane/actions/runs/48010082507) [#184のCI](https://github.com/awop-work/awop-control-plane/actions/runs/48214605851)

## Findings

- #160と#184ではRunnerの割当と試験構成が異なり、初期キャッシュ状態も記録から確定できない。共通DBの2ケースは同条件の局所計測が済んでいる。CI全体では同条件の比較が残る。[共通DB検査の比較](../../tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T032527Z-coordinator-matched-ci-database-cases.md)

## Follow-up

- G1・G2の最終完了記録には、CI全体の比較結果または計測条件についての受入判断が必要。
