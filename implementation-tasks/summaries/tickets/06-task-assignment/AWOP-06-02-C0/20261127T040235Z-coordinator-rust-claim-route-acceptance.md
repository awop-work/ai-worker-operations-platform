# AWOP-06-02-C0 担当変更と Runner 受領・指示取得のローカル確認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:02:35Z

## 実行結果

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` を比較基準にし、担当変更、Runner の Task 受領、指示取得を操作一覧で実装済みとした。公開ルートと同じパスを一覧に登録し、3操作の分類を HTTP 契約テストで確認した。

## 変更Path

- `crates/awop-control-plane/src/http.rs`
- `crates/awop-control-plane/src/browser_assignment.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/tests/http_contract.rs`

## 検証

- 同じ合成データの PostgreSQL を複製して、旧版の認証・指示取得処理と Rust の HTTP を比較した。未送信2件の取得順、処理直後の空応答、30秒で失効した指示の再取得、旧 Session、別の復元世代、Repository Binding の失効の7ケースで応答が一致した。再取得した指示の更新は2回、もう一方は1回。Binding 失効時は両方とも指示を保持した。
- 旧版と比較済みの自己受領・担当解除、FIFO、失効、再送と、担当解除と指示取得が競合する試験を受入根拠とした。Task 受領では、同じ旧版用 fixture を使い、初回と同一再送が `ACCEPTED` と `DUPLICATE` に分かれ、Claim、Lease、Execution、指示が各1件となることを確認済み。Viewer の受領は要件どおり拒否する。[担当変更](../../../2026-11/26/20261126T131958Z-coordinator-control-plane-rust-assignment-and-gates.md) [競合と再送](../../../2026-11/27/20261127T024516Z-coordinator-control-plane-parity-regression.md) [受領権限](../../../../../requirements/06-task-assignment.md)
- 操作一覧は97件中89件が実装済み、8件が部分対応。HTTP 契約テスト3件と、migration 79件を適用した空 DB 上の通し試験が通過した。Rust の試験用ビルドにはローカルのコンパイル済み依存を使用した。

## Follow-up

実 Runner・Web との統合と CI・VPS は移植後に確認する。
