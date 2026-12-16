# AWOP-17-19-C10 本体提案の記録と見送り・優先順位の契約の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-15T14:46:12Z

## 実行結果

本体提案の作成、見送り、優先順位と修正内容の変更を共通APIに追加し、確認済みの版だけを採用できることを確認した。 [担当者の検証記録](./20261215T125055Z-slot-1-attempt-01.md)

## 変更Path

`openapi/browser*.yaml`、`schemas/browser/task.schema.json`、`browser-api/feedback.ts`、Rustの照合規則、生成物、共通試験と契約版。

## 検証

契約生成の再現、型検査、TypeScriptの696件と公開パッケージの検査が成功。共通149例を読むRustの適合性試験を再実行して成功した。

## Findings

開発中の起票と問い合わせ由来の確認記録を区別する。現管理者、対象、本文版、更新版を照合し、顧客識別子やリンク用の追加項目を拒否する。

## Follow-up

実際の認可、保存、画面と本人のRunnerの接続はAWOP-17-19-C5、C8、C9で確認する。
