# AWOP-09-19-C11-D2 実行Summary

- Worker: Coordinator
- Attempt: 復旧後にFinalizerを手動開始するHTTP試験
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T18:18:36Z

## 実行結果

Control PlaneのStaging配布元 `7712161` で、旧CommitとPushの完了を照合したExecutionを、担当者が公開APIで手動開始した。CommitとPushを指定した要求はHTTP 409になった。Draft PRの手動開始は成功し、同じ要求を再送した後も現在のExecutionには命令が1件だけ残った。Runnerの受領APIはそのDraft PR命令を返した。旧Commit・Pushの行を試験開始前の保存内容と照合した。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`。既存の専用DB試験にBrowserのGET・POSTとRunnerの受領を追加。検証したファイルのGit blobは `df2e3b694920eb6e74415108c861eb3d49e99abc`。

## 検証

- `cargo test --locked --offline -p awop-control-plane --lib --no-run`、`cargo fmt --all -- --check`、`git diff --check` が成功。
- 既存のローカルPostgreSQLに専用DBを作り、Migration 80件を適用した。`finalizer_resume_requires_intact_evidence --ignored --test-threads=1` が1件成功、失敗・skip各0件。試験DBと一時ロールは終了時に削除した。

## Findings

- 新旧操作の命令配送、公開APIの権限、復旧証拠、DB上の重複防止を一つの試験で確認した。実Gitや署名済みRunnerの検証は含まない。
- Worker試行15は共通CLI上で `settings-unsupported` と記録された。実行ログが示す停止理由はワークスペースの利用額上限。Coordinatorが確認済みの試験差分を配布候補へ復元して実行した。

## Follow-up

- 署名済みRunnerとControl Planeを組み合わせた再接続試験、退避後のCLI応答喪失の検証が残る。Runner側の検討は [AWOP-09-19-C11-D1-R1](../AWOP-09-19-C11-D1-R1/20261206T165816Z-coordinator-finalizer-resume-response-loss.md) を参照。
