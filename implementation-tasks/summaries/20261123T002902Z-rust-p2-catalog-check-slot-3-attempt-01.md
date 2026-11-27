# rust-p2-catalog-check 実行Summary

- Task: rust-p2-catalog-check
- Worker: slot-3
- Attempt: ec475f16-4fd4-4453-a8cd-c47ba6f8dc03
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T00:29:02.603Z

## 実行結果

既存 probe を維持し、任意省略可能な contracts カタログの正式 Schema を AJV と Rust jsonschema にローカル登録して検査する処理を追加しました。製品生成の対象は拡張していません。

## 変更Path

- xtask/src/main.rs
- tools/contracts/contracts.mts
- spec/schema-profile.md

## 検証

- cargo +stable run -p xtask --locked --offline -- contracts verify --scope probe: 成功。生成物の一致と8件の TypeScript／Rust 判定一致を確認。
- cargo +stable run -p xtask --locked --offline -- contracts check: 成功。
- 一時ディレクトリでの contracts check: P2 の5 Schema、および const・items と相対パス／fragment 参照を持つ2文書で成功。未知文書、未知 fragment、不正 Schema、不正 JSON、重複キー、ID／パス不一致は失敗することを確認。
- rustfmt +stable --check --edition 2024 xtask/src/main.rs: 成功。
- git diff --check: 成功。

## Findings

- なし

## Follow-up

- なし
