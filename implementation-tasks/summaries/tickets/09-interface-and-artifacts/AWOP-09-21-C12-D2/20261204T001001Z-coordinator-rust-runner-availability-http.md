# AWOP-09-21-C12-D2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Runner利用可否の公開HTTP検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T00:10:01Z

## 実行結果

本人向けRunner一覧の取得と、CLI利用状況の取得を、同じ読取Transaction内で分けた。CLI利用状況の取得に失敗した場合はSavepointまで戻り、本人の一覧を返す。CLIの状態は両方 `UNKNOWN` になる。

AWOP-05-10-R35の可否同期では、現行復元世代を整数、小数部が0の表記、指数表記で送っても、同じ状態を返す。両方の現在のWorker報告と差分を照合し、公開HTTPで確認して受け入れた。

## 変更Path

- `crates/awop-control-plane/src/browser_runner_settings.rs`
- `crates/awop-control-plane/src/runner_availability_device.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで局所試験6件が成功した。Runner一覧4件、復元世代の入力2件。
- 既存ローカルPostgreSQLの隔離DBに80件のMigrationを適用・照合し、`session_http_matches_cookie_csrf_and_persisted_transition` が1件成功した。現在世代の3表記、端数の400、別世代の409、正常なCLI状態、参照エラー時のHTTP 200と `UNKNOWN`、別Projectの403を確認した。隔離DBは試験後に削除した。
- `git diff --check` は成功した。

## Findings

- 状態参照エラーの試験で、CLI以外のRunner項目は正常時と一致した。取得失敗の再現は隔離DB内だけで行った。
- 保持した判定と旧入力の根拠は固定版 `26d9455` の `project-settings-read-repository.ts` と `runner-availability.ts`。数値入力はNode 24で18表記を照合した。
- [一覧のWorker記録](./20261204T000611Z-slot-1-attempt-01.md)と[数値入力のWorker記録](../../05-local-runner/AWOP-05-10-R35/20261204T000851Z-slot-2-attempt-01.md)。

## Follow-up

- 修正を含む配布版で同じ公開APIを確認する。
