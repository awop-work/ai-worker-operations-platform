# rust-p5-typescript-package 実行Summary

- Task: rust-p5-typescript-package
- Worker: slot-2
- Attempt: d04fe0cd-0141-4d96-8cd3-cc9d9c8423ef
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T04:38:29.783Z

## 実行結果

既存のTypeScript生成物と公開パッケージを検証した。生成器の再実行前後で4生成ファイルのハッシュは一致し、既存12入口のソースは固定版11c5bc6から変更されていない。今回新たなソース変更は行っていない。

## 変更Path

- なし

## 検証

- npm run typecheck: 成功。strict設定の型検査を通過。
- git diff --check: 成功。
- node --experimental-strip-types tools/contracts/generate-typescript.mts: 成功。4生成ファイルの再生成前後のSHA-256はすべて一致。重名schemaのrename警告が1件出た。
- npm test: 成功。256件成功、失敗・skipなし。
- npm pack --dry-run: 成功。公開物84ファイルを確認。生成型、validator、旧入口が含まれる。tarballのSHA-1は固定Web検証に使用されたローカルパッケージと一致。

## Findings

- 報告（未検証）: wire入口は438の構造validatorとBrowser・Runner・Schemaの生成型を公開する。意味規則と公開エラーは既存facadeが担当する。
- 報告（未検証）: 既存証跡にはP1 probeの8判定、固定旧版との35件比較、旧12入口のexport名一致、固定Web 08b9f11での新パッケージを用いた型検査・API 99件・scope 36件の成功が記録されている。今回のdry-run配布物はその証跡のパッケージと同一ハッシュ。
- 報告（未検証）: 生成validatorの設定は型変換、デフォルト値の追加、追加プロパティの削除を無効化し、外部参照は登録済みローカルschemaに限定する。既存テストで入力の非変更、削除確認、参照範囲を確認した。
- 報告（未検証）: Web依存ロックの更新、固定Git SHAの配布、live Control Plane検証、およびRustとの全出力照合は本タスクの範囲外。

## Follow-up

- なし
