# AWOP-03-03-D1 会話で参照する草案の状態とダイジェスト

- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T22:14:47Z

## 実行結果

依頼が草案または承認待ちの状態にあるときだけ現行草案を読む。草案を戻した後は残存する草案行を参照しない。現行草案は既存の契約検証で正規化し、保存済みの内容ダイジェストと照合する。不一致のときは新しい会話命令を登録しない。

## 変更Path

- `crates/awop-control-plane/src/request_conversation_intake.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Control Plane `3dc0c73` の現行作業ツリーで `cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` は1件成功。既存PostgreSQLの専用DBで80件のMigration適用・照合に成功し、試験後にそのDBを削除した。
- 旧版の契約正規化で計算したダイジェストを持つ草案は、会話コマンドの文脈に含まれた。本文だけを変えると503かつ新規命令なし。依頼PATCHでCLARIFYINGに戻すと、同じ草案行が残る状態でも新規命令の `currentDraft` は空になった。その文脈での認証済み結果配送は初回ACCEPTED、同一再送DUPLICATEで、保存結果は1件だった。
- `git diff --check` は成功した。

## Findings

- 旧版 `26d9455` の `contract-draft-repository.ts` では、依頼状態で現在草案を絞り、永続本文を正規化して保存ダイジェストを検証していた。現行Rustの発行と受理は同じ文脈読取を使う。[旧版との比較](../../../2026-12/03/20261203T051426Z-review-intake-validation-consumers-dec03p-slot-1-attempt-01.md)

## Follow-up

- 今回の結果配送は旧版と同じ空の草案文脈を現行の公開入口で作った。実配布物で旧版発行済み命令を引き継ぐ試験は残る。
