# Runner R2 の互換検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-23T19:14:07Z

## 実行結果

Runner 基準 `84ab9b8` と Protocol `a716dbb4` を参照し、Repository Binding の保存互換と HTTP 送信の非同期条件を受け入れた。Credential 更新・復旧の候補には修正を依頼した。

## 変更Path

- なし。判断根拠に用いた候補は `crates/awop-runner/src/identity/repository_binding.rs` と `crates/awop-runner/src/transport/http.rs`。

## 検証

- Binding 候補 `77b6ff9b` を旧版と双方向で照合し、3 種の保存形式、BOM/NEL、同意と所有者限定権限を確認した。候補のハッシュは検証前後で一致した。
- HTTP 候補 `622d0ee8` は Rust 1.99.1 のオフライン固定ビルドと `Send` のコンパイル確認に成功した。一時証明書とループバックで信頼の有無、HTTPS、リダイレクト、HTTP 状態、期限と中断を確認した。

## Findings

- Credential 候補 `48423531` は Keychain 項目が欠落している場合も、別の rotation handle を確認する前に terminal resolution へ進む。旧版 `src/credentials/credential-lifecycle.ts:679–711` は handle と phase を先に照合する。

## Follow-up

- HTTP の workspace への接続、既存の TLS 信頼集合、Session・Availability の全体検証を進める。Credential は pending 操作の修正後に旧ケースを照合する。
