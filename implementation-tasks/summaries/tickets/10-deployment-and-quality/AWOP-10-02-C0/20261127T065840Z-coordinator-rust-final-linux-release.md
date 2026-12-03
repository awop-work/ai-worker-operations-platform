# AWOP-10-02-C0 Control Plane 最終ソースの Linux 配布候補

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T06:58:40Z

## 実行結果

C6 の自動 Finalizer の排他と C8 の添付保持の修正を含む作業ツリーを Linux amd64 の Rust 1.99.1 で再コンパイルし、配布物を共通基盤のランタイムに保存した。配布アーカイブの SHA-256 は `d14ff3e231196a085b548ef2071d52d519dcd9f225537b9ed45684128307be41`。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md) [前回のビルド記録](20261127T064557Z-coordinator-rust-locked-release-build.md)

## 変更Path

- 追記したのはこの実行記録。最終ビルドのための追加ソース変更はなし。

## 検証

- ネットワークを無効にした Linux amd64 環境で `cargo build --workspace --release --locked --offline` が通過し、`awop-control-plane` を再コンパイルした。前回候補と比較し、バイナリ2本の SHA-256 が変わったことを確認した。
- 同じビルドから生成した2つのアーカイブのバイト列が一致した。中央の配布検査を使い、Linux amd64 ELF、ファイルチェックサム、固定 Protocol、Cargo.lock、操作一覧97件、および作業ツリーと同じ migration 79件を確認した。保存したアーカイブも SHA-256 を再照合した。
- アーカイブを展開し、専用の空の PostgreSQL 16 に `awop-db apply-local` で79件を適用した。`awop-control-plane --local-preview` で Health と正常停止を確認した。
- 会話の `delivery` と `results`、自動 Finalizer、Runner メッセージに同じ空 JSON を送信し、HTTP 状態と公開エラーが固定旧版の実際の Route と一致した。旧版の関連単体試験86件が通過した。

## Findings

- 配布候補の操作一覧は実装済み93件、部分対応4件。上記で確認した4つのエラー応答の一致は、各操作の全分岐の互換性を示すものではない。

## Follow-up

- 実 Runner・Web と接続した互換性確認、ホスト型 CI、VPS での検証は移植後の工程。今回は隔離したローカル環境での配布ビルドと起動試験を受け入れた。
