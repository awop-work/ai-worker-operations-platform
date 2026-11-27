# rust-cp-c7-baseline-draft-read 実行Summary

- Task: rust-cp-c7-baseline-draft-read
- Worker: slot-1
- Attempt: aed65e92-259e-40c1-b8f4-da66475469fb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T13:58:02.720Z

## 実行結果

既存の読取契約を調査しましたが、Rust 実装と fixture は未完成です。ファイルは変更していません。

## 変更Path

- なし

## 検証

- cargo check --workspace --locked --offline: 成功。指定された CARGO_HOME と stable toolchain、独立した一時ビルド先を使用。既存ワークスペースの検査であり、未実装のルートは検証していません。

## Findings

- 報告（未検証）: 読取には PROJECT_VIEW が必要で、Viewer も許可されます。
- 報告（未検証）: 履歴は draftVersion、createdAt の昇順で取得します。Draft と履歴の本文は構造、参照整合性、非公開データを検証してから返します。
- 報告（未検証）: baseSourceDigest と履歴の reason は保存値の検証対象ですが、公開 JSON には含まれません。

## Follow-up

- 指定された2ファイルにルートと契約互換の本文検証を実装し、一時コピーで組み込みを検証する必要があります。
- 正常系、非開示、不正保存状態を含む合成 fixture と実 DB 検証が必要です。
