# AWOP-10-02-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T05:50:18Z

## 実行結果

`awop-db status-local` で Prisma の適用履歴を読み取れるようにした。`check-drain-local` は、Finalizer の成功結果を受理した後も継続処理が済むまで残件を報告する。どちらも DB を読み取り専用で開く。

## 変更Path

- `crates/awop-control-plane/src/bin/awop-db.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL で、既存79件の適用済み履歴、巻き戻し、未適用、未完了、checksum 不一致を区別できた。
- 合成 DB に、受理済みで継続処理が未完了の成功結果を1件用意した。旧版は Finalizer の残件を0件と数え、修正後は1件を報告して終了コード1を返した。継続処理済みの時刻を記録すると、Finalizer の残件は0件に戻った。
- Rust 1.99.1 で macOS arm64 と Linux amd64 のリリースビルドが成功した。両方の操作台帳は一致し、97操作のうち84件が実装済み、13件が部分対応だった。各アーカイブは84ファイルと SHA-256 を照合した。Linux 版は隔離 DB で履歴照合、Health 200、正常停止を確認した。

## Findings

- 継続処理を持つ成功結果は、旧実装でも `continuationHandledAt` が空の間は再開対象となる。後続の外部操作を伴うため、ローカルの排出判定でも残件として扱う。
- この受入は DB CLI の局所変更に限る。C9 全体の常駐処理と運用手順の受入判定は別途必要。

## Follow-up

- 受理済みの処理を含む切替と切戻しを、C1〜C9 の残る分岐が移植された時点で検証する。
