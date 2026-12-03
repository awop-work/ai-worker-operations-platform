# AWOP-04-13-C1 無効な Workflow 結果の公開応答を修正

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:15:08Z

## 実行結果

固定 Protocol で外側の Workflow 形式を読めても、発行済みの実行指示に適用できない結果がある。Rust は無効な `IMPLEMENTATION` 結果の種類を501としていた。固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `task-transport.ts` と実装結果の検証に従い、409 `TASK_TRANSPORT_INGRESS_REJECTED` として処理する。

## 変更Path

- `crates/awop-control-plane/src/runner_workflow_explore_continuation.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 合成 PostgreSQL の HTTP 入口で、無効な結果を修正前に送り501を再現した。修正後は409を返し、保存済みの継続指示は1件のままだった。
- 同じ HTTP 試験に含まれる正当な保存済み結果の再送、改変拒否、調査後の Task 継続も通過。現行ローカルビルドで Rust 通常試験139件、合成 PostgreSQL 試験16件、HTTP 契約3件、Browser・Runner HTTP 回帰、ライブラリ Clippy と整形に成功した。
