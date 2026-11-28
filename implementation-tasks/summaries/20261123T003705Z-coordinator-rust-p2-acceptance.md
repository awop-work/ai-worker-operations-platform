# Rust 移植 P2 の受入

- 担当: Coordinator
- 状態: 完了
- 対象: Protocol
- 記録日時: 2026-11-23T00:37:05Z

## 成果

`schemas/common` に共通 ID、Envelope、Internal API、Operation、Result/Event の JSON Schema 5件を作り、`schemas/catalog.json` に登録した。旧入口と Schema、補足規則、検証の対応は `spec/contract-inventory.md` に記録した。

4件の補足規則には、UTF-16 と UTF-8 の境界、欠落と null、公開エラーの順、Operation Digest、Worktree 名、期限と再送を記録した。状態の取得・永続化、認可、Git と OS の操作は現行の所有先で確認する。

## 受入時の検証

- 5件の Schema と全定義をローカルで解決し、共通 Schema を登録した隔離コピーで `contracts check` と `contracts verify --scope probe` が成功した。未解決の定義参照は失敗し、P1 の8入力は再生成後も同じ判定だった。
- Consumer 固定版 `11c5bc6ea5aac5b6b335536417daa01259e966be` を Git archive から別途ビルドした。Node の公開 npm subpath を経由して35ケースを実行し、公開結果、エラー、Digest、UTF-8 バイト列が既存値と一致した。比較器の型検査にも成功した。
- 共通 CLI で各成果と統合タスクを受け入れた。 [統合の実行記録](20261123T003612Z-rust-p2-common-slot-1-attempt-03.md)

## 引継ぎ

共通 Schema と規則を参照して P3 の Runner API と P4 の Browser API を定義する。Rust／TypeScript の製品パッケージの生成と意味規則の実装は P5 で確認する。
