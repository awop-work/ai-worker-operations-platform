# Rust移植のエラー差分とArtifact互換試験 実行Summary

- Task: rust-migration-error-only-differences
- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec、control-plane
- Updated At: 2026-12-04T02:50:36Z

## 実行結果

実行結果、保存状態、再試行が同じ場合は、エラーコードやログの表現だけの差を移植対象から除外する。未定義のタスクサブコマンドは両版とも実行前に拒否するため、終了コードと標準エラーの差1条件を除外した。当初30項目のうち23項目、個別条件は53件が残る。

## 変更Path

- `awop-rust-migration-plan-20261122.md`
- `crates/awop-control-plane/tests/artifact_volume_compat.rs`

## 検証

- Runner旧版 `84ab9b8` のCLI引数検査とRustの処理を確認した。ローカルのRust Releaseバイナリも未定義のサブコマンドを拒否した。
- Control Plane旧版 `26d9455` の書込経路で生成した固定の合成データを埋め込み、旧Artifactの読取・復号、Rustでの再読込、削除、破損拒否、ファイル権限を確認した。対象試験は1件成功し、対象Clippy・`rustfmt --check`・`git diff --check` も通過した。

## Findings

- R8には配布バイナリから未同梱の旧JSを参照する経路の確認が残る。
- Artifact互換試験は通常のCargo試験で実行される。GitHub Actionsでは未実行。

## Follow-up

- 既存CIに組み込むDB試験の残りは8件。配布版の受入は別途追跡する。
