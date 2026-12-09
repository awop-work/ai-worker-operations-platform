# AWOP-04-13 実行Summary

- Task: AWOP-04-13
- Worker: coordinator
- Attempt: manual-impact-review-http-20261204T012625Z
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T01:26:25Z

## 実行結果

認証済みのRunner HTTPで実装・検証・評価から影響レビューまで確認した。現在のImpact Mapに属するプロジェクトの機能ノードと、同じリポジトリのコードグラフノードをレビュー命令に含める。命令に依頼・契約・計画・評価証跡を結び付けた `replanContext` を含める。

## 変更Path

- `crates/awop-control-plane/src/runner_workflow_impact_context.rs`
- `crates/awop-control-plane/src/runner_workflow_explore_continuation.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存ローカルPostgreSQLの今回専用DBでMigration 80件の適用・整合確認に成功。試験後に専用DBを削除した。
- `cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --quiet` が1件成功、失敗0。別リポジトリのノードと古い基準コミットでは409で結果・命令・Snapshotは各0件。正常な評価結果では204でレビュー命令が1件。レビュー結果の受理で確認済み影響2件、草案1件、現行Snapshot 1件を保存し、タスクはREVIEWへ進んだ。評価・レビューの同一再送で重複保存なし。
- 旧形式の保留中レビュー命令に対し、JSON数値の `1` と `1.0` の差だけなら同じ評価の再送を受理し、評価の要約が変わる場合は409を返した。保存済み命令の更新・再作成なし。
- 上記の3ファイルを対象に `git diff --check` が成功。

## Findings

- Control Planeの起点は `3dc0c73` のローカル作業ツリー。Workerのattempt 02は検証結果から評価命令の発行までを確認した部分報告で、回収結果は差し戻し。上記の評価・レビュー・再送はCoordinatorが追加確認した。
- 初回試験で欠けていた別リポジトリ、検証の証跡、Provider監査の入力を試験データに追加した。第三者サービスへの接続は発生していない。
- 旧形式に対して確認した範囲は発行済み命令が保留中の評価再送。旧形式の命令を新たに実行する試験は行っていない。

## Follow-up

- 再計画結果の `taskPlanId` 省略と理由の別名は別の2条件。公開HTTPで旧版が保存するかの確認が残る。
- 署名済みRunnerとStagingでの検証はG1・G2の配布版で行う。
