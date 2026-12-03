# AWOP-09-19-C11-D2 Rust Control Plane の旧形式 Finalizer

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:51:04Z

## 実行結果

旧形式の手動 Finalizer API で、指定されたスナップショットと作業ブランチをサーバーの現在値と照合する。Commit、Push、Draft PR の順序を保ち、前段の結果から Runner 指示を作る。未実行の指示は `UNKNOWN`、保存済みの成功結果は同じ操作 ID で返す。

## 変更Path

- `crates/awop-control-plane/src/{browser_finalizer_start,browser_finalizer_legacy_start}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL と認証付き HTTP で、旧形式の Commit 成功結果の再送、初回の指示作成、同じ操作 ID の重複防止を確認した。
- 合成結果に対し、Commit が成功してから Push、Push のリモート参照が一致してから Draft PR の各指示を保存した。異なる作業ブランチと異なる Commit の指定を拒否した。
- `cargo fmt --all -- --check` と `cargo clippy --workspace --locked --offline --all-targets -- -D warnings` が成功した。

## Findings

- 旧 `src/control-server/workflow/finalizer/finalizer-production-composition.ts` と `src/control-server/runner-transport/finalizer-command-queue-transport.ts` を照合した。指示の受付と結果の照会を Control Plane が担当し、実際の Git 操作は Runner へ委譲する。

## Follow-up

- 実 Runner、本物のリポジトリを使う Finalizer の統合受入は未実施。
