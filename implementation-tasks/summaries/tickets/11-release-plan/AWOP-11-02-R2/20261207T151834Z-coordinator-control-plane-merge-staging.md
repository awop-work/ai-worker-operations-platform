# AWOP-11-02-R2 実行Summary

- Worker: `coordinator`
- Attempt: RustのDEMO作成と回帰試験の統合、Staging配布 `20261207151242`
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T15:18:34Z

## 実行結果

PR #179と#180の差分を[PR #180](https://github.com/awop-work/awop-control-plane/pull/180)にまとめ、`develop` の `ecd2b5c7783a90272b9c185aa7400b8d747f93c3` に取り込んだ。重複した[PR #179](https://github.com/awop-work/awop-control-plane/pull/179)を閉じた。Staging VPSのRust Control Planeを `control-plane-ecd2b5c7783a-dedc966658b8f50e` に更新した。

## 変更Path

- control-planeの `.github/workflows/ci.yml`、`.github/actions/run-rust-synthetic-demo/action.yml`
- control-planeの `crates/awop-control-plane/src/bin/awop-db.rs`、`crates/awop-control-plane/src/browser_project_create.rs`、`crates/awop-control-plane/src/runner_task_receipt.rs`
- control-planeの `crates/awop-control-plane/tests/browser_auth_http.rs`、`crates/awop-control-plane/tests/initial_analysis_demo_http.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- マージ後のGit tree `fee0ba9e19241cf2b518e8b1f3e3b37ce6b18670` は、通常PRのCIを通過した `c5d712e` と一致した。Rustの合成初期解析、Rust DB契約、必須check、既存のCritical database gatesは成功済みの結果を採用した。[PRのCI](https://github.com/awop-work/awop-control-plane/actions/runs/47832248446)
- 中央リポジトリ `68291e3` の `deployment/staging/preflight.sh` が成功した。既存キャッシュからLinux amd64の配布物をビルドし、配布アーカイブを再梱包した結果とのバイト一致、SHA-256、配布manifestを確認した。
- `deployment/staging/deploy.sh` を既存SSHで実行した。処理の排出、サービス切替、ローカルとHTTPSのヘルスチェック、受付再開に成功した。切替中にローカルの初回接続が拒否されたが、後続のヘルスチェックは成功した。配布記録のソースSHA、成功段階、保留・適用マイグレーション0件を照合した。VPSで稼働中のRustプロセスとリリース先の一致、およびWeb `68adf446` の稼働を読み取りで確認した。

## Findings

- [Stagingへの通知](https://github.com/awop-work/awop-control-plane/actions/runs/47849260362)は成功した。[中央の配布実行](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/47849516009)に割り当て可能なRunnerがなく、ジョブ開始前に取り消した。公開リポジトリでは既存のRunnerグループを使用できない。今回の配布は承認済みのMacからSSHで完了した。

## Follow-up

- G1の残る実機条件は、一般Taskの限定実行、Finalizerの復旧、Codex実行中の停止と再接続。G2の旧実装・移行用比較器・重複CIの撤去はG1受入後。
