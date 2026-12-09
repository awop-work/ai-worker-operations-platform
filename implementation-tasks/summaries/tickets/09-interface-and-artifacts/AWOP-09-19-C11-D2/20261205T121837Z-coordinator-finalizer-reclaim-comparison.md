# AWOP-09-19-C11-D2 Finalizer再取得の比較

- Worker: Coordinator
- Attempt: Rust側の実DB検証とWorker報告の受入
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:18:37Z

## 実行結果

旧版と同じ合成Fixtureを使い、同じRunnerと復元世代で、期限切れの割当が旧Executionのセッションに紐づく場合を確認した。旧版は新セッションから再取得でき、`SAFE_STOPPED` を保存した。RustのHTTPルーターは新セッションに空の割当結果を返し、旧割当の所有者、状態、バージョン、命令本文を保持した。

既存の正当な再取得と結果保存も確認した。試験内でExecutionを新セッションへ紐づけた場合、Snapshotが有効なら同じ割当を再取得できた。Snapshotが失効した場合は拒否した。これらのテスト変更を受け入れた。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs` の既存再取得テストに、旧Executionに紐づく割当の拒否とDB行の照合を追加した。

## 検証

- `cargo test --offline -p awop-control-plane --lib finalizer_reclaims_expired_claim_and_keeps_unknown_remote_outcome --no-run` 成功。
- 既存のローカルPostgreSQLの専用Fixtureで同テストの完全修飾名を指定した。1件成功。最初の実行はテスト名が一致せず、0件だったため判定に使わなかった。試験後に作成した専用DB2件、ロール、接続情報を削除した。
- 対象Repositoryのテスト差分と `git diff --check` を確認した。[Worker報告](20261205T121531Z-slot-1-attempt-02.md)

## Findings

- R1には、旧割当を再取得できる範囲と停止結果の保存状態に互換性差がある。[旧版の実DB検証](20261205T121457Z-coordinator-legacy-finalizer-reclaim-db.md)

## Follow-up

- 現行の認証・Execution所有を維持し、旧割当の処理結果を現行セッションで安全に確定できる条件を追う。今回の試験は製品側の互換性修正やStaging検証を含まない。
