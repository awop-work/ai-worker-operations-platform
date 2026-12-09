# AWOP-03-01 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-05T00:33:44Z

## 実行結果

承認済みの依頼に作成キーを再送すると、旧版と同様に409を返す。承認前と取下げ後の再送は既存の依頼を返し、作成監査は1件に保つ。同じ会話結果を2つのHTTP経路から同時に送ると、一方を受理し、他方を重複として返す。結果の保存は1件で、異なる内容での再送は拒否した。

## 変更Path

- `crates/awop-control-plane/src/request_mutations.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 隔離PostgreSQLに80件のマイグレーションを適用し、照合した。
- `cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http --test project_deletion_http -- --ignored --test-threads=1` のうち、ブラウザー認証HTTPは1件成功、失敗・skip 0件。
- `git diff --check` 成功。

## Findings

- 旧Control Plane `26d9455` の `src/app/api/projects/[projectId]/requests/route-implementation.ts` と `src/control-server/request/request-api.ts` は、既存の承認済み依頼を作成要求の再送に返さない。旧Runner `84ab9b8` の `src/transport/conversation-transport-http.ts` は503を受けると同じ会話結果を再送する。Rustは同時配送を初回から受理または重複として応答する。[正式Ticket](../../../../03-request-contract/tickets/AWOP-03-01.md)

## Follow-up

- 配布版での受入は移植計画の配布・試験の残件で追う。
