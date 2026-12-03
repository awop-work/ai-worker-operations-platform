# AWOP-10-02-C1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:29:53Z

## 実行結果

`awop-db check-drain-local` で現行世代の安全キューの `PENDING` と `SENT` を残件に含めた。処理済みの安全キューと通常キューはこの件数には加えない。

## 変更Path

- `crates/awop-control-plane/src/bin/awop-db.rs`
- `README.md`

## 検証

- 合成 PostgreSQL で安全キューだけが1件残る場合に残件1と終了コード1を確認。処理済みにすると残件0と終了コード0。通常キューの送信済み行がある状態で検証した。
- Rust の書式と `awop-db` の Clippy、オフラインビルドが成功。

## Findings

- 残件の状態と分類は `crates/awop-control-plane/src/safety_outbox.rs` が実際に再開するキューと照合した。今回の受入は読み取り専用の排出判定。

## Follow-up

- 移植完了時の切替と切戻しの確認で、保守時の排出判定を使用する。
