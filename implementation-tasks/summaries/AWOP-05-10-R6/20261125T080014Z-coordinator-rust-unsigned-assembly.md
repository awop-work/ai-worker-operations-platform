# AWOP-05-10-R6 Rust Runner の未署名配布検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:00:14Z

## 実行結果

旧 Runner の 0.1.31 ローカル配布素材と、Rust Runner の Release ビルド、Swift Host、限定 TypeScript 解析 bridge、同じ Node の CA Bundle を使い、未署名の arm64 App と配布構成を組み立てた。`verify-unsigned` で検証し、同梱ランチャーが不正引数を終了コード2で拒否することを確認した。

## 変更Path

- 配布ワークフロー・インストール済み App の変更なし。検証成果物はローカルの一時領域に作成した。

## 検証

- `cargo build --release --locked --workspace`、Swift Host コンパイル、TypeScript 6.0.3 による bridge コンパイル、`assemble-unsigned`、`verify-unsigned` が成功。
- Fixture の Swift Host と Rust Runtime はともに Mach-O arm64。配布マニフェストの SHA-256 は `dcdefaf544cbfa3f884f3664227c34145431b531977c35ee73f9f6ce51f27e0f`。R4 の復元処理、R5 のチャネル、R6 の診断を含む最終ビルドの Rust Runtime は SHA-256 `ecdc9d73e1acb6b9f5c486df90d74b5576fd6029ab48fcf434afa8d2ca5a72de`。
- 通常の収集に含まれない `verifies_assembled_arm64_bundle` に組み立てた App を渡し、配布検証、新しいディレクトリへの stage、既存 stage への再実行拒否を確認した。
- 最終差分で `cargo test --workspace --locked -- --test-threads=1` は Runner 250件、Runner 統合2件、Release 10件、xtask 4件が通過した。途中の並列実行では既存 LaunchAgent fixture が一度失敗した。
- `cargo clippy --workspace --all-targets --locked -- -D warnings` は未接続の Worktree／Artifact Port の未使用、既存のエラー型やテストの lint で不合格。Release の合格条件を変更していない。
- 保存済み `runner-finish-20261124-release-workflow-candidate.patch` の現行 workflow への適用可否を `git apply --check --whitespace=error` で確認した。

## Findings

- ローカルの未署名配布検証は完了。今回の組み立ては旧版と同じ 0.1.31 を使った配布 fixture で、既存ユーザー環境を更新していない。
- 通常の Task 実行と開発中の固定 Protocol での接続が未受入。正式な署名／公証、DMG の導入、既存登録を使った更新・切り戻しは別途確認が必要。

## Follow-up

通常実行の受入後、同じ固定契約とビルドを使って正式配布の署名・導入・切り戻しを検証する。
