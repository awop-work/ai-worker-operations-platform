# AWOP-04-13-C1 Workflow 結果の拒否応答を旧版と揃える

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:39:18Z

## 実行結果

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の Runner transport では、エンベロープが有効でも内部 Workflow 結果の照合に失敗すると `409 / TASK_TRANSPORT_INGRESS_REJECTED` を返す。Rust 版も同じ応答に揃えた。不正な結果では保存行を作らない。[対象 Ticket](../../../../04-workflow/tickets/AWOP-04-13-C1-result-continuation.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_workflow_replay.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 隔離 PostgreSQL を使う Browser HTTP 試験で、Trace 欠落が修正前は `400`、修正後は `409` となり、結果行が作成されないことを確認した。同じ試験で、会話結果の `/delivery` 受付後に `/results` へ再送すると重複として応答し、異なる結果の再送は拒否することも確認した。
- 以前の隔離 HTTP 試験の組み立てが既存ライブラリを再利用していた。現在のソースからライブラリと試験バイナリを再作成し、HTTP 契約3件と Browser HTTP 回帰が通過した。再作成にはキャッシュ済み依存を使った。
- Rust 単体139件、隔離 PostgreSQL 17件、ライブラリ Clippy、整形、差分検査も通過。
