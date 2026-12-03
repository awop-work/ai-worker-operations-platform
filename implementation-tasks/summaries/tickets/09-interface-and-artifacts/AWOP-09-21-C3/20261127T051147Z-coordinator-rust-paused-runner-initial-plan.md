# AWOP-09-21-C3 Runner 一時停止中に初期 Task Plan の結果を受理

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:11:47Z

## 実行結果

一時停止前に Runner へ発行した契約承認指示から戻った初期 Task Plan は、現在の接続と Project の紐付けが有効なら受理する。旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `request-plan-control.ts` は、既発行の承認結果を処理する際、現在の Runner と Session を照合している。Rust でも承認済み契約、Map、Evidence とキューの整合を確認し、実行開始時には従来の Runner 可用性の条件を適用する。

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `crates/awop-control-plane/src/request_initial_plan_store.rs`

## 検証

- 合成 PostgreSQL で、命令と Session を維持した Runner を `PAUSED` に変更してから初期 Task Plan を受理した。同一結果は `DUPLICATE`、異なる内容の再送は競合となり、計画、Task、キューと受理記録は1組だった。
- Rust 通常試験139件、合成 PostgreSQL 試験16件、整形と差分確認が成功した。[初期 Task Plan の互換性検証](20261127T044913Z-coordinator-rust-initial-plan-receipt.md)
