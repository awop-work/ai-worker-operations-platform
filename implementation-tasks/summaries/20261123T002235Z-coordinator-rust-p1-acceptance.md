# Rust 移植 P1 の受入

- 担当: Coordinator
- 状態: 完了
- 対象: Protocol
- 記録日時: 2026-11-23T00:22:35Z

## 成果

`spec/contract-inventory.md` に、Control Plane の74 Route・96 HTTP操作と、Protocol の公開12入口・35モジュールを記録した。各操作は固定版の実ハンドラーと次の仕様作業に対応する。直接呼び出しと、OAuth・運用ヘルス確認・共有定数などを経由する間接利用をソースから確認した。

`xtask` に契約の検査・生成・比較の入口を追加した。Rust 1.99.1 と既存 npm 版を固定し、TypeScript 生成用の依存関係を製品パッケージから分けた。使用した検証入力は `conformance/probe`、生成の対応範囲と例外は `spec/schema-profile.md` と `spec/generator-exceptions.md` に記録した。

## 受入時の検証

- クリーンな作業コピーで `contracts check`、`contracts verify --scope probe`、`contracts generate`、`contracts verify --scope probe` が成功した。ローカル参照の解決と未登録参照の拒否、8入力の両言語判定、再生成差分なしを確認した。
- 固定版の全96操作と実ハンドラーを台帳に照合した。既存13テストの参照先が存在し、4件の Operation Identity fixture は旧公開関数の判定と Digest のバイト列に一致した。
- Worker の現行完了報告を確認し、共通CLIで生成ツールと契約台帳をそれぞれ受け入れた。 [生成ツール](20261123T001213Z-rust-p1-toolchain-slot-1-attempt-02.md) [契約台帳](20261123T002130Z-rust-p1-inventory-slot-1-attempt-04.md)

## 引継ぎ

正本の仕様、共通の意味検証、固定配布と Web の統合検証は P2〜P6 の受入対象。P2 は固定済みの共通契約ソースから着手した。
