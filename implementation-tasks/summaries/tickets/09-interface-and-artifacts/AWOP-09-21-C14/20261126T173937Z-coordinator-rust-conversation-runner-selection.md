# AWOP-09-21-C14 Runner 交代後の会話結果を照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T17:44:43Z

## 実行結果

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` は、Requester に現在割り当てられた Runner と受信した結果の Runner を照合する。同じ利用者の別デバイスが同じ Project に接続すると、両方に有効な Binding が残り得る。Rust の通常会話結果でも現在選択されている Runner との一致を、結果反映と同じ Transaction で確認するようにした。適用済み結果の同じ内容の再送は、既存の `DUPLICATE` を返す。

受領済みの会話操作を安全停止した結果も旧版の挙動に合わせた。選択中の Runner であれば、一時停止中も `SAFE_STOPPED` を保存できる。

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Linux amd64 の隔離 PostgreSQL に 79 件のマイグレーションを適用し、会話を受け取った Runner と同じ利用者の新しい有効 Binding を再現した。`delivery` と `results` は元の Runner の結果を 409 で拒否し、結果行を作成しなかった。元の Runner が再び選択されると、同じ結果を受理した。
- 回帰試験の初回は、Fixture の計算順が旧版の保存ダイジェストと異なり、正常系の照合に失敗した。旧版の固定シリアライズ順に合わせ、空の DB から再試験して成功した。
- 同じ HTTP 試験で会話操作の発行後に Runner を `PAUSED` にし、停止結果が `ACCEPTED`、同一再送が `DUPLICATE` となることを確認した。Task 計画の表示内容も維持された。
- Rust の整形と Clippy が成功した。直前の Runner 選択修正を含む通常テスト 140 件と、最終差分を含む Linux amd64 の隔離 DB 試験が成功した。
