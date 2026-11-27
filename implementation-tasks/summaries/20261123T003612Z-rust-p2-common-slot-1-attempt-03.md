# rust-p2-common 実行Summary

- Task: rust-p2-common
- Worker: slot-1
- Attempt: 46bff291-8864-4195-ad3f-7287edf51a33
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T00:36:12.080Z

## 実行結果

固定旧版の公開 npm subpath を Node の標準パッケージ解決で読み込み、35 fixture の比較と指定ゲートを完了しました。

## 変更Path

- conformance/v1/compare-common.mts
- conformance/v1/manifest.json

## 検証

- node --experimental-import-meta-resolve conformance/v1/compare-common.mts <固定旧版ビルドディレクトリ>: 成功。35 fixture の期待結果、公開エラー、Digest、UTF-8 の照合が一致。
- cargo +stable run -p xtask --locked --offline -- contracts check: 成功。カタログのローカル参照と未登録参照の拒否を確認。
- git diff --check: 成功。ただし未追跡ファイルは Git の diff 検査対象外。
- cargo +stable run -p xtask --locked --offline -- contracts verify --scope probe: 成功。生成物の一致と8件の TypeScript／Rust 構造判定の一致を確認。

## Findings

- 報告（未検証）: 解決先が指定された旧版ディレクトリ内であることを検査します。固定 commit 由来の確認は、Coordinator が指定した独立ビルドを前提としています。
- 報告（未検証）: 既存の未追跡ファイルと変更を保持しました。

## Follow-up

- なし
