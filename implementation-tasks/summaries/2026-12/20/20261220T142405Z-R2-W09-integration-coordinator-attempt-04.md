# R2-W09 受領から統合確認、安全停止までの結合試験

- Worker: Coordinator
- Attempt: 手動記録 04
- Outcome: completed
- Execution Repository: workflow、control-plane、spec
- Updated At: 2026-12-20T14:24:05Z

## 実行結果

[前回の確認](./20261220T045811Z-R2-W09-integration-coordinator-attempt-03.md)後、awop-control-plane #209 の参照先を awop-workflow #12 の `9088e3c4a471` に更新した。サーバーの `33d01b31200e` と同じ内容で、試験用のPostgreSQL 16を使った82件が通った。利用者のデータは使っていない。

## 変更Path

- awop-workflow の [`tests/support/completion.rs`](./20261220T063218Z-R2-W09-workflow-integration-tests-slot-1-attempt-01.md) で、完了判定の試験も既存の自動修正用の一時DBを使うようにした。試験データの時刻は受領側と同じ時計で記録する。
- awop-control-plane の `Cargo.toml`、`Cargo.lock`、`.cargo/config.toml`、`vendor/workflow/awop-workflow/` を固定版に揃えた。
- 同リポジトリの `crates/awop-control-plane/` 以下では、`tests/browser_auth_http.rs` の[提出先の保存](./20261220T055512Z-R2-W09-browser-finalizer-integration-slot-1-attempt-01.md)と[統合確認](./20261220T062718Z-R2-W09-browser-confirmation-integration-slot-2-attempt-01.md)、`src/map_incremental_application.rs` と `src/map_incremental_application_write.rs` の[マップ確定](./20261220T062301Z-R2-W09-map-integration-slot-1-attempt-02.md)、`src/runner_result_safety.rs` の[停止時の担当](./20261220T065315Z-R2-W09-safe-stop-integration-slot-1-attempt-01.md)を試験する箇所だけを変更した。

## 検証

- Workflowで `cargo test --locked --offline --test receipt_database -- --ignored --test-threads=1` の7件と順序を変えた4件が成功。共有する試験は各トランザクションをロールバックし、前後でチケット、履歴、命令、結果など6テーブルの件数が変わらなかった。CI設定の追加は不要だった。
- Control Planeで `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`git diff --check` が成功。
- CIのDB試験から対象を選び、専用DBに移行を適用して `cargo test --locked --offline` で直列に実行した。ブラウザとDB契約12件、停止条件1件、Runner等31件、マップ2件、割り当て等13件、統合処理2件、安全停止等7件、受領等7件、固定版のWorkflow 7件が成功した。バックアップ・復元を含む全工程はGitHubのCIで確認する。

## Findings

- [初回のマップ試験](./20261220T055613Z-R2-W09-map-integration-slot-2-attempt-01.md)の前段では、受領時の提出先と実際の検証結果が揃っていなかった。前段からやり直し、マップの公開だけではチケットは完了せず、公開終盤の失敗でも版と監査が元に戻ることを確かめた。
- 完了したチケットを停止試験のために待機状態へ戻した際、担当記録が完了したままで、停止の報告は409になった。試験で同じ実行の担当を復元すると204になり、再送しても枠は一度だけ解放された。担当と変更予約は残った。サーバーの拒否条件は変更していない。
- 以上は手元で確認した事象。旧コミットのCIのログは取得していないため、当時の失敗原因との一致は未確認。

## Follow-up

[実行順](../../../EXECUTION_ORDER.md#r2-w09)に沿って、awop-protocol #35 と awop-workflow #12 をサーバーより先に取り込む。取り込み後のコミットが変わった場合は参照版を揃えて再検証する。実際の提出先の審査記録を作り、取り込みの照会から完了まで確認する作業は [AWOP-17-14-C5](../../../17-phase-2/tickets/AWOP-17-14-C5.md) に残す。
