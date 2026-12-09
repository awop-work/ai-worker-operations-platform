# AWOP-03-08 承認待ちの契約の改版

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-04T16:25:54Z

## 実行結果

承認待ちの依頼に新しい案が届くと、依頼の状態・版・更新時刻を保ったまま、契約版を追記する。直前の承認済み版から承認待ちに移す操作の再送では、内容の一致を引き続き要求する。同一案の再送は保存済みの版を返す。

## 変更Path

- `crates/awop-control-plane/src/request_contract_reapproval.rs`
- `crates/awop-control-plane/src/request_specification_change.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 専用のローカルPostgreSQLで80件のマイグレーションの適用と照合が成功。試験専用DBは終了時に削除した。
- `cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` が成功。既存の監査再送7ケースに加え、第1版・第2版と既存監査の保持、第3版の追加と同内容再送、依頼の版・更新時刻の保持を確認した。ブラウザ向け承認APIは第2版を409で拒否し、第3版の承認を保存した。
- 対象Rust本体の `rustfmt --check` と `git diff --check` が成功。

## Findings

- 旧版 `control-plane@26d9455` の `src/control-server/request/reapproval-persistence.ts` と `src/control-server/request/reapproval-default-ports.ts` は、承認待ちで内容が変わった場合に契約版を追記し、依頼を承認待ちのまま維持していた。
- 別案提出はサービス関数、承認はブラウザ向けHTTPを使って確認した。

## Follow-up

- Runnerからの提出を通した一連の動作とStaging配布版での動作は未検証。
