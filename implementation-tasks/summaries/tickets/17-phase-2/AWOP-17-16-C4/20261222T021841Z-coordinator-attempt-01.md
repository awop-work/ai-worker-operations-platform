# AWOP-17-16-C4 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-22T02:18:41Z

## 実行結果

通常のFinalizerが送る要求と、Control Planeが受けて保存する処理をそれぞれ確認した。

## 変更Path

- Runner の crates/awop-runner/src/runtime/installed_finalizer/ownership.rs（5bbd37fff57f）と maps.rs（d283b90e2da2）、transport/finalizer/loopback.rs（63df38266b71）
- Control Plane の crates/awop-control-plane/src/runner_incremental_map.rs（1f58f96388db）と tests/map_incremental_http.rs

## 検証

Runner で `cargo test --locked --offline -p awop-runner --lib finalizer -- --test-threads=1` を実行し42件成功、無視0件。初回試行で待受ができなかった `finalizer_baseline_map_http_loopback`、`finalizer_cli_http_loopback`、`cli_socket_dispatches_owner_local_requests_including_finalizer_without_delaying_status` も成功した。ローカルGitで周辺ファイルを再解析し、競合時の再照会を確認した。

Control Plane では移行110件を適用した専用 PostgreSQL 16 で、受領から完了までの準備と増分公開のHTTP試験を順に実施した。最初の版を読み、別の確定後に古い更新案を拒否、次の版から同時提案の一方のみを確定した。別の専用DBで保存の失敗と履歴移行の試験も各1件成功した。

## Findings

Runner のループバックは合成応答、サーバーの HTTP 試験は合成の提案を用いた。マップ公開試験には先にブラウザー試験で作成する合成ユーザーが必要だったため、独立したDBに準備して再実行した。

## Follow-up

両実装を直接接続したときの送信と保存を引き続き確認する。
