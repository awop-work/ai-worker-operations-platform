# Runner R2 の Session と TLS 受入

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-23T21:54:12Z

## 実行結果

Runner 基準 `84ab9b8` と Protocol `a716dbb4` に対し、Session 接続・交代、TLS の組込み、Credential 更新の再検証を受け入れた。

## 変更Path

- なし。確認した候補は `crates/awop-runner/src/transport/{session,http,trust}.rs`、`crates/awop-runner/src/identity/credential_rotation.rs`、`Cargo.lock`。

## 検証

- Session `07dc15b5` は、WSS 選択、失敗時に現行 Session が残ること、再使用 ID の拒否、旧世代と未対応 Schema の候補閉鎖、成功時の交代、Credential 失効時の切断を確認した。
- TLS `e54ff516` と lock `ebc2bf02` は Rust 1.99.1 の固定オフラインビルド、合成の信頼設定、実 macOS の信頼ルート取得、ローカル HTTPS を確認した。固定 Node 版と同じく、不正な追加 CA までに読んだ有効な証明書を保持する。
- Credential rotation `b2bda0f0` は、更新順序、Keychain 欠落、旧世代、期限切れ、別 handle、同じ ACK の再試行を確認した。

## Findings

- Availability `a2da4cbc` の独立検証では、全 Binding の順序と権限、手動停止、待機中の切断と再試行を確認した。Worker の検証は中断したため、ハッシュ固定で再検証する。
- Git identity は旧版との19件の比較で4件の差があり、修正を依頼した。

## Follow-up

- 現行の HTTP アダプター、Pairing、再認証、Repository Setup を Runner 起動経路に組み込む。署名済み App の CA 同梱と実導入は R8 で確認する。
