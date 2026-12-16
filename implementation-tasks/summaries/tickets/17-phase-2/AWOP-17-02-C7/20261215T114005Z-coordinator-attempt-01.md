# AWOP-17-02-C7 プロジェクト作成時のリポジトリ指定契約の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: awop-protocol
- Updated At: 2026-12-15T11:40:05Z

## 実行結果

作成時の任意のURL指定を共通APIに追加した。名前のみの作成を維持し、連携時は初回解析の予約まで確定して初めて成功を返す。 [担当者の検証記録](./20261215T113458Z-slot-2-attempt-01.md)

## 変更Path

`openapi/browser-project.yaml`、`schemas/browser/project.schema.json`、`spec/rules/browser-project.md`、該当する型・検証規則・共有例と契約版。

## 検証

Rust・TypeScriptの生成結果と公開定義を照合。TypeScriptの627件が成功し、公開パッケージでも名前のみ・URLあり・入力不正と重複先情報の拒否を検査した。

## Findings

連携専用の失敗はURL指定がある場合に限り、既存の再認可と重複時の応答を使う。全ファイルのRust書式検査には既存の差分が残る。

## Follow-up

WebとControl Planeで同じ版の定義を使い、同時実行や失敗時に空のプロジェクトが残らないことを専用DBで確認する。
