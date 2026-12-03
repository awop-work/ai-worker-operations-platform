# AWOP-03-08 Rust Control Plane の契約再承認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:04:16Z

## 実行結果

承認済み Contract の Goal、受け入れ条件、対象 Repository、許可範囲、除外範囲を比較する。変更があれば、旧版とその Approval を保持したまま新しい Contract Version を追記し、Request を承認待ちに戻す。実行中 Task の待機要求と契約監査を同じトランザクションに保存する。

## 変更Path

- `crates/awop-control-plane/src/{browser_requests,request_contract,request_contract_reapproval,request_contract_reapproval_audit,request_contract_version_write,runner_conversation_contract_draft}.rs`

## 検証

- 隔離 PostgreSQL で、権限のない要求と範囲を変えない変更の拒否、旧版と Approval の保持、新版、待機要求、監査の保存を確認した。同じ要求の再送は同じ版を返し、異なる内容での上書きを拒否した。
- `cargo fmt --all`、`cargo clippy --workspace --locked --offline --all-targets -- -D warnings`、`cargo test --workspace --locked --offline` が成功した。通常のテストは135件成功し、再承認の DB シナリオは別に実行した。

## Findings

- 旧実装の待機要求を `src/control-server/request/reapproval.ts` と `reapproval-default-ports.ts` で照合した。旧計画に対する Claim の拒否は、Rust の `claim_reservation.rs` が現在の Request 状態と承認済み Contract Version を照合する。

## Follow-up

- 仕様意図の Runner 結果から再承認要求と Task Plan の見直しに接続する。実行中 Task の停止と再開、再承認後の Planned Impact と競合の再評価は、それぞれの入口と合わせて検証する。
