# AWOP-03-01-D1 取下げ済み依頼の詳細検証

- Worker: Coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T11:40:18Z

## 実行結果

Control Planeの配布版で失われた本人向けの取下げ済み詳細を復元した。承認前の4状態から取下げた場合に、GETで `WITHDRAWN`、取下げ日時、直前の状態を確認できる。旧版 `26d9455` の本人・Project境界、一覧の除外、取下げの終端性を維持した。Control Plane `3dc0c73` 上の作業差分を確認し、このチケットの変更を受け入れた。

## 変更Path

- `crates/awop-control-plane/src/browser_requests.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- `cargo test --offline -p awop-control-plane --test browser_auth_http --no-run` 成功。
- 既存の専用PostgreSQL `awop_test` で `session_http_matches_cookie_csrf_and_persisted_transition` を実行した。取下げ4状態の詳細、`no-store`、一覧除外、他人・他Projectの404、取下げ後の変更拒否の各チェックを通過した。
- その後の基準Map確定ケースは503（`BASELINE_DRAFT_UNAVAILABLE`）で、統合テスト全体は失敗した。PostgreSQLで `evidence_ownership_scope_check` 違反を確認した。
- 専用DBに未適用だった4件には、この制約を更新する `20261008020000_initial_impact_confirmation_evidence` が含まれていた。Rustの `awop-db apply-local` で4件を適用し、`check-local` で80件の一致を確認した。
- 同じDBで統合テストを再実行したところ、先に実行される受領済み割当のケース（`browser_auth_http.rs:555`）が失敗した。基準Map確定まで再到達していない。
- `git diff --check` 成功。

## Findings

- 既存Webは取下げ済み詳細の3項目を既に受け付ける。Web・Protocol・DB schemaの変更は不要だった。
- 基準Map確定の再検証と、取下げ詳細修正を含む配布版の検証は残っている。

## Follow-up

- G2の統合検証で、受領済み割当のfixtureの再実行条件を確認し、基準Map確定まで通した後に配布版を検証する。
