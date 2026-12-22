# AWOP-17-14-C7 実行Summary

- Worker: Coordinator
- Attempt: 03
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-22T04:23:19Z

## 実行結果

Runner #91 の依存が参照する Protocol と、macOS 配布物の検証で要求する版を da21b77709cb にそろえた。

## 変更Path

- crates/awop-runner-release/src/verify.rs の PROTOCOL だけを更新。Runner 8b544acf8d19。

## 検証

CIの旧版 a161c7376791 では config::tests::protocol_embedded_revision_matches_dependency が失敗した。検証用コピーで固定値を更新し、cargo test --locked --offline で同じ試験1件と awop-runner-release の verify::tests 6件が成功した。異なる版の拒否も確認した。対象ソースとCargoの依存ファイルを作業ツリーと照合し、cargo fmt --all -- --check と git diff --check に成功した。

## Findings

Cargo.toml と Cargo.lock は Protocol #37 の版を参照していた。配布物の照合に使う定数だけが前回の 72150786c891 を指していた。照合条件の変更はない。

## Follow-up

正式な署名、配布、実機での更新は実施していない。
