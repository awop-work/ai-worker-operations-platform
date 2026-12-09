# AWOP-10-03-R2 実行Summary

- Worker: `coordinator`
- Attempt: 復元拒否試験の取り込みとStaging配布通知
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T00:20:03Z

## 実行結果

[PR #181](https://github.com/awop-work/awop-control-plane/pull/181)を `develop` の `90c0bd4084102aadb1cf625624272f2c7720005d` に取り込んだ。Staging配布通知が成功し、同じ時刻に中央のDeploy Staging実行が作成された。

## 変更Path

- control-planeの `.github/workflows/ci.yml`、`crates/awop-control-plane/src/backup_local_test.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 親コミットは `ecd2b5c7`。マージ後のGit tree `f96b9ac298ac633589d8052da85e6329b5defb68` は既存CIが成功した `7584b82` と一致した。[通常CI](https://github.com/awop-work/awop-control-plane/actions/runs/47860273221) [局所試験とCIの記録](./20261207T161839Z-coordinator-restore-rejection-pr-ci.md)
- Notify Staging Deployの送信ステップが成功。中央のDeploy Stagingは確認時点で待機中。差分は試験とCI設定の2ファイルで、確認範囲はGitHubの配布通知まで。[送信](https://github.com/awop-work/awop-control-plane/actions/runs/47952535968) [中央の実行](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/47952563111)

## Follow-up

- 旧実装と比較用CIの撤去はG1受け入れ後。
