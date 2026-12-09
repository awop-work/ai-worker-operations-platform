# review-g2-cp-critical-db-parity 実行Summary

- Task: review-g2-cp-critical-db-parity
- Worker: slot-1
- Attempt: 00def49b-ed8d-4577-a555-1898048427c6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T02:38:43.756Z

## 実行結果

固定 checkout の HEAD と tree は指定値に一致した。旧 DB テストと Rust 側の主要 assert、および CI の選択方法を照合したが、取下げ後の詳細、Human Gate の認可・DONE、Project／Repository 条件のすべてについて旧側と Rust 側の一対一対応を確認できていない。したがって移植範囲全体の同等性や旧テストの削除可否は判定できない。検査と報告だけを行い、ファイル変更やテスト実行はしていない。

## 変更Path

- なし

## 検証

- git -C [local path omitted] rev-parse HEAD HEAD^{tree}: HEAD 80a6048fc1ccf1edb55add3bd7b92533adbfce84、tree e04fdb4cc4a8fbabfa56156ef825c948ad45785b を確認。Git は sandbox 内で一時 cache を作れない旨を警告したが、識別子は出力された。
- Runner 認証・失効の静的照合: 旧 tests/integration/awop-07-12-r6-runner-authentication.test.ts:86 は credential digest が生値と異なること、再認証後に旧 credential が REVOKED、新 credential が ACTIVE、旧 credential の接続が拒否されることを確認する。Rust crates/awop-control-plane/tests/runner_session_http.rs:34 は再接続で旧 session CLOSED・新 session CONNECTED、credential 失効後の接続が 401 になることを確認する。同ファイル:529、:588、:628 は bindings・sessions の失効、途中失敗 rollback、接続との競合を確認する。旧テストは ci.yml:264 の通常 critical DB gate、Rust は #[ignore] だが ci.yml:180 の runner_session_http 明示実行に含まれる。credential 再発行の全 assert の対応は未確認。
- Project／Repository 条件と Lease の静的照合: 旧 tests/integration/runner-repository-setup.test.ts:129 は Repository 権限書込み失敗時に両 binding が残らず、競合後の安全な再試行で各 binding が一つに収束すること、同:153 は membership 離脱との競合後に権限を残さないことを確認する。Rust crates/awop-control-plane/tests/browser_auth_http.rs:2160 は Lease が有効なら START を返し、別 owner、期限切れ、Repository binding の REVOKED、後続の INVALIDATED Execution では観測できないことを確認する。旧テストは ci.yml:265 の通常 critical DB gate、Rust の親テストは #[ignore] だが ci.yml:180 の browser_auth_http 明示実行に含まれる。Rust の setup 競合・membership 離脱との完全な対応は未確認。
- 取下げ後の詳細の静的照合: 旧 tests/integration/awop-03-01-request-persistence.test.ts:385 は WITHDRAWN、取下げ前状態、時刻、version、および承認状態へ戻れないことを確認する。tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:212 は取下げ済み依頼が private list に含まれないことを確認する。Rust crates/awop-control-plane/tests/browser_auth_http.rs:2037 は取下げ結果と後続 GET の一致、no-store、4 種の取下げ前状態、および list からの除外を確認する。Rust は ci.yml:180 で ignored を明示実行。旧 list は run-product-database-gates/action.yml:116 付近から選択されるが、旧の取下げ後詳細 GET に対応する assert と旧 persistence テストの CI 選択は未確認。
- Human Gate 認可・DONE の静的照合: 旧 tests/integration/awop-07-07-c2-gate-auth-race.test.ts:289 は同時決定で成功・失敗各一件、APPROVED version 1、履歴・decision・audit 各一件を確認し、ci.yml:277 で通常実行される。旧 tests/integration/awop-04-13-human-gate-done-fence.test.ts:71 は同一 Project・Task の OPEN Gate のみ未解決とし、別 Project／Task と閉鎖後は false とする。このテストは task-workflow-continuity.yml:4 のパス限定 PR workflow で実行される。Rust crates/awop-control-plane/tests/browser_auth_http.rs:1831 は閲覧者・admin ごとの可視 Gate、非公開項目の除外、認証なし拒否を確認し、ci.yml:180 で ignored を明示実行する。決定競合・認可失効と DONE fence の Rust 側対応 assert は未確認。
- 受付競合と Lease の静的照合: 旧 tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:604 は同時受付の成功一件・SERVICE_CLAIM_LIMIT 拒否一件と敗者側の rollback を確認し、ci.yml:274 で通常実行される。Rust crates/awop-control-plane/src/claim_reservation.rs:495 は容量超過時の PROJECT_LEASE_LIMIT、SERVICE_OUTBOX_LIMIT、retry 時刻と generation fence のロックを確認し、ci.yml:190 で ignored を名前指定して実行する。crates/awop-control-plane/src/runner_task_receipt.rs:487 は不一致時の書込みゼロ、受理・再送後の各 row 一件と stale 拒否を確認する ignored DB テストだが、ci.yml の明示選択には名前が見当たらない。これらは旧側の同時受付そのものの assert と同一ではない。
- テスト実行: 契約に従い、新規テスト・DB 操作は実行していない。CI の実行結果ではなく、固定 checkout の workflow とテストコードの静的確認である。

## Findings

- 報告（未検証）: 受付競合の CI 保証に差がある。旧 admission-transaction.test.ts:604 は同時受付で一件だけ成功し、敗者の受付書込みが rollback されることを確認する。Rust の CI 選択済み claim_reservation.rs:495 は容量判定とロックの確認であり、この競合結果を直接 assert しない。runner_task_receipt.rs:487 の受理・再送 DB テストも ignored のまま CI の明示選択に見当たらないため、これらの証拠だけでは旧ゲートを置き換えられない。要件 requirements/10-deployment-and-quality.md の 18.2 は単一の有効 Claim と受領時の競合再確認を求める。

## Follow-up

- 指定 read scope 内で旧の取下げ後詳細 GET、Human Gate 認可失効・DONE、および Project／Repository 競合に対応する Rust の具体的 assert と CI 選択を引き続き照合する。
- 受付競合について、Rust の別の CI 選択済み DB テストが旧の勝者・敗者と rollback を直接保証するか確認する。確認できるまで旧テストを削除候補として確定しない。
