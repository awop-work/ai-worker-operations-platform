# protocol-private-request-scope 実行Summary

- Task: protocol-private-request-scope
- Worker: slot-2
- Attempt: 0c6abb61-b19b-4c41-9fc9-ccefe21c9f7f
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-13T04:17:13.240Z

## 実行結果

listProjectRequests に任意の scope=private を追加し、仕様ルールと生成型を更新しました。省略時の挙動、認証、レスポンス形状、既存エラーを維持しています。一時コピーでの全体検証は成功しましたが、作業ツリーでは書き込み範囲外の contract-revision.json の更新が残っています。

## 変更Path

- openapi/browser-request.yaml
- spec/rules/browser-request.md
- bindings/typescript/src/generated/browser.ts

## 検証

- cargo run -p xtask --locked --offline -- contracts check: 一時コピーで成功。ローカル参照の解決と不正参照の拒否を確認。
- cargo run -p xtask --locked --offline -- contracts generate: 成功。生成物の差分は browser.ts のみ。Runner の同名スキーマ警告あり。
- cargo run -p xtask --locked --offline -- contracts verify --scope all: マニフェストを再生成した一時コピーで成功。Rust 38ファイル、TypeScript 4ファイルの再現性を確認。Rust 45件成功。共通fixture 35件、意味検証41件、構造検証25件が一致。
- npm run typecheck: 一時コピーで成功。
- npm test: 一時コピーで257件成功、失敗0件、スキップ0件。
- npm pack --dry-run --ignore-scripts: 一時コピーで成功。86ファイル、1.2 MB。公開entrypointと更新済みBrowser型を確認。
- git diff --check: 作業ツリーで成功。変更は指定範囲内の3ファイル。
- node --experimental-strip-types tools/contracts/contract-revision.mts . check: 作業ツリーで失敗。仕様変更により既存マニフェストのダイジェストが不一致。一時コピーでは再生成後に成功。
- OpenAPI・生成TypeScript型の追加検証: スキーマで許容1件、拒否6件を確認。生成型で許容3件、拒否5件を確認。POST、認証、全5ステータスのno-store、成功・400レスポンスの維持を確認。

## Findings

- 報告（未検証）: contract-revision.json は仕様変更時に更新が必要ですが、指定の書き込み範囲外です。作業ツリーのままでは npm build 時のマニフェスト検査が失敗します。
- 報告（未検証）: 一時コピーで検証した変更対象3ファイルは作業ツリーと一致しています。Node 24.22.3、Rust 1.99.1、npm 11.19.1を使用しました。指定のnpm 11.9.0はオフライン取得に失敗しました。
- 報告（未検証）: HTTPでの重複query拒否、本人・Project境界の実行時検証はControl Plane側の範囲です。既存のRunner向けテストは変更していません。
- 報告（未検証）: 専用ブランチ perf/private-request-list で作業し、ステージ、コミット、外部接続は行っていません。

## Follow-up

- contract-revision.json を読み書き範囲に追加し、既存ツールによる再生成を許可してください。
