# rust-r8-runner-unsigned-ci-gate 実行Summary

- Task: rust-r8-runner-unsigned-ci-gate
- Worker: slot-1
- Attempt: 23f18fcf-011a-4fdc-8cf8-9f737b87367f
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T14:18:25.372Z

## 実行結果

指定された検証済み候補を通常 CI に適用し、固定 Rust workspace のビルド・テストと unsigned 配布の組み立て・スモークを追加しました。既存の CI 手順と署名付き Release ワークフローは維持しました。

## 変更Path

- .github/workflows/ci.yml

## 検証

- git diff --check: 成功。
- ruby -r yaml -e 'YAML.load_file('\''.github/workflows/ci.yml'\'')': 成功。ローカル Ruby の未ビルド gem に関する警告あり。
- bash -n: 成功。加えて YAML から全 run ブロックを抽出して bash -n に渡し、構文検査に成功。
- CARGO_NET_OFFLINE=true rustup run stable cargo test --locked --workspace: 提供された Cargo キャッシュと独立した一時 target を使用して成功。153 件成功、3 件 ignored。stable の rustc は固定版 1.99.1。
- rustup run stable cargo fmt --all -- --check: 成功。
- CI の Validate unsigned Rust distribution ステップを抽出してローカル実行: 提供された legacy 入力と既存 Rust release 実行ファイルを一時領域にコピーして成功。Swift Host と TypeScript analyzer のコンパイル、assemble-unsigned、verify-unsigned、CLI と analyzer のスモークを実行。sandbox-exec の権限警告が出たが、ステップの終了コードは 0。

## Findings

- 報告（未検証）: 現行 CI と候補の SHA-256 は指定されたベースラインと候補の値に一致した。
- 報告（未検証）: 実際の self-hosted macOS ARM64 runner には固定 Rust 1.99.1 と rustfmt が必要。GitHub 上の CI は実行しておらず、ローカルでは release ビルドを再実行せず提供された実行ファイルを使用した。

## Follow-up

- なし
