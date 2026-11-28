# AWOP-09-09-R4 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T17:24:33Z

## 実行結果

構造化 Artifact の Runner 送信をRustへ移した。現在の実行権限、スコープ、内容 digest、容量を照合し、既存 Volume v1 形式で暗号化する。保存情報と監査を同じ取引で確定し、中断時の回復記録を残す。

## 変更Path

- `crates/awop-control-plane/src/runner_artifact_ingress.rs`
- `crates/awop-control-plane/src/artifacts.rs`
- `crates/awop-control-plane/src/artifact_volume.rs`
- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/main.rs`

## 検証

- Rust のオフラインテストが成功。Artifact と Backup に同じ鍵素材を使えないことを確認した。

## Follow-up

実 PostgreSQL を使う中断復旧・容量競合・監査の試験、全経路の運用移植は未実施。
