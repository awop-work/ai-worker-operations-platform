# AWOP-09-05-C1-I2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／統合確認の公開GET・POSTの結合検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:44:16Z

## 実行結果

統合確認の候補取得と確定を、同じ隔離PostgreSQLで認証済みの公開HTTPから確認した。候補取得では成功済みExecutionに対応する候補を返した。確認では、開始中・実行中または必須Artifact不足で409を返し、Task、履歴、監査を保持した。正常確認後はDONE、状態履歴2件、確認監査1件となった。2件のWorker報告を受け入れた。[候補取得の実行記録](../AWOP-09-05-C1-I1/20261203T233825Z-slot-1-attempt-01.md) [確認の実行記録](./20261203T234158Z-slot-1-attempt-01.md)

## 変更Path

- `crates/awop-control-plane/src/browser_integration_confirmation.rs`
- `crates/awop-control-plane/src/browser_integration_confirm.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --quiet` は1件成功、失敗・skipなし。Migration 80件を適用・照合し、検証後に隔離DBを削除した。
- Workerの `cargo test --locked --offline -j 2 -p awop-control-plane --lib browser_integration_confirmation` は候補取得の差分で3件、書き込み修正後は4件が成功。対象Rustソースの整形確認と `git diff --check` は成功。

## Findings

- 旧Control Plane `26d9455` の `src/control-server/persistence/integration-confirmation-evidence-repository.ts` は成功済みExecutionを対象に含める。別Projectからの取得拒否と、Offline時のREVIEW応答は認証済みHTTPで維持された。
- 旧Control Plane `26d9455` の `src/control-server/task-assignment/implementation-done-fact-repository.ts` と `task-state-transition.ts` は、アクティブなExecutionがある場合にWAITINGからの解除を拒否する。正常系のDONE履歴では、WAITINGだったExecutionをアクティブな実行として記録しないことも確認した。

## Follow-up

- Stagingの配布版で統合候補の取得から確認の保存まで検証する。
