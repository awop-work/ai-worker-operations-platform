# Runner Rust 移植 R1 受入Summary

- Worker: Coordinator
- Attempt: R1 最終受入
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-23T18:20:21Z

## 実行結果

Runner のローカルブランチ `codex/rust-runner-migration` で、R1 の7タスクを受け入れた。固定した Protocol `a716dbb4c07967feb1737922408bedfc794b4164` を使い、現行 Runner `84ab9b88b281af2aac237c1239f0b1e0951f273a` の設定と保存形式を Rust の起動入口に接続した。検証した状態だけを Runtime に渡す。

## 変更Path

- `.gitignore`、Cargo workspace の定義・ロック・ツールチェーン指定
- `crates/awop-runner/src/` の起動、設定、Journal v1、Checkpoint v2、保存処理

## 検証

- macOS arm64／Rust 1.99.1 で `cargo +stable build --offline --locked`、`cargo +stable test --offline --locked`、`cargo +stable fmt --all -- --check`、追跡・未追跡ファイルの差分空白確認が成功。
- 旧 TypeScript と Rust がそれぞれ保存したファイルを相互に読み取り、ID・状態・チェックサムが一致。Rust の保存権限は `0600`。Journal の同時受領、結果の再送、通知済みへの遷移と、書込失敗時に直前の状態が残ることを確認。
- 隔離した既定パスで正常・不在、破損・読取エラー・チェックサム不一致を確認。明示された相対または空の `HOME` を拒否し、未設定時は OS のホーム解決を使用。サービス接続前の全ケースが失敗終了することを確認。

## Findings

- Journal と起動入口の初回報告で見つかった互換差分を修正し、最終ソースと再検証結果から受け入れた。
- 実機の登録・通信、署名済み配布物は後続の作業範囲。実装はローカルブランチにある。

## Follow-up

- R2 の初回タスクを Worker に割り当て、登録情報 v2 と同じ Runner を継続する再認証条件の移植を開始した。Credential の Keychain アダプターは登録情報の受入後に進める。

## 関連記録

- [Journal 最終実行Summary](./20261123T180700Z-rust-r1-runner-journal-slot-1-attempt-05.md)
- [起動入口 最終実行Summary](./20261123T181939Z-rust-r1-runner-local-state-slot-1-attempt-03.md)
