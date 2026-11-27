# rust-p1-toolchain 実行Summary

- Task: rust-p1-toolchain
- Worker: slot-1
- Attempt: 2b500092-1118-47c8-b500-d9de328ee4c5
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T00:12:13.279Z

## 実行結果

P1 probe の固定ツールチェーン、分離 npm 開発依存、カタログ検査、生成および検証入口を追加しました。既存の公開 npm package と runtime 契約は変更していません。

## 変更Path

- .gitignore
- Cargo.toml
- Cargo.lock
- rust-toolchain.toml
- xtask/Cargo.toml
- xtask/src/main.rs
- tools/contracts/README.md
- tools/contracts/contracts.mts
- tools/contracts/package.json
- tools/contracts/package-lock.json
- schemas/catalog.json
- conformance/probe/cases.json
- conformance/probe/wire.json
- conformance/probe/ids.json
- conformance/probe/refs-envelope.json
- conformance/probe/generated/generated.ts
- conformance/probe/generated/standalone.cjs
- conformance/probe/generated/wire.rs
- conformance/probe/generated/catalog.rs
- spec/schema-profile.md
- spec/generator-exceptions.md

## 検証

- cargo +stable run -p xtask --locked --offline -- contracts check: 成功。ローカル参照の解決と未登録参照の拒否を確認。
- cargo +stable run -p xtask --locked --offline -- contracts verify --scope probe: 成功。生成物の再生成差分なし、TypeScript と Rust の8入力の構造判定が一致。初回は一時出力から Ajv の依存を解決できず失敗したが、修正後に再実行して成功。
- git diff --check: 成功。未追跡ファイルはこのコマンドの検査対象外。
- cargo +stable run -p xtask --locked --offline -- contracts verify --scope unknown: 想定どおり終了コード1で拒否。
- ./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --types node --target ES2022 --module NodeNext --moduleResolution NodeNext tools/contracts/contracts.mts: 成功。

## Findings

- 報告（未検証）: 指定ブランチ、基準コミット、入力ハッシュと8ケースを確認しました。
- 報告（未検証）: Schema の UTF-16、欠落と null、format、未知フィールド、公開エラーとの境界を記録しました。
- 報告（未検証）: 製品契約の網羅的な互換性、Consumer 統合および Web bundling は今回の probe では未検証です。
- 報告（未検証）: 既存の conformance/v1 と spec/contract-inventory.md は変更していません。

## Follow-up

- なし
