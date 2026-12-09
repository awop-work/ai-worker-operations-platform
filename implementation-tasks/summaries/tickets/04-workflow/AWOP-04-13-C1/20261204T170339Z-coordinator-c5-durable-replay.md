# AWOP-04-13-C1 保存済みWorkflow結果の再送

- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T17:03:39Z

## 実行結果

保存済みのWorkflow結果と後続処理の証跡に完全一致する再送を、元命令が未配信の場合と、解放済みの過去Claimに大きい試行番号がある場合に受理する。試行番号の比較は同じClaim内で行う。初回の結果受付には引き続き配信済みの命令が必要。

## 変更Path

- `crates/awop-control-plane/src/runner_task_workflow_replay.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- control-plane `3dc0c73` に再送修正を含む作業ツリーで、`cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` は1件成功。既存のローカルPostgreSQL内の隔離DBに80件のマイグレーションを適用・照合し、試験後に隔離DBを削除した。
- どちらの条件付き再送でも認証済みHTTPは204を返し、結果・証跡・後続命令を重複させなかった。未配信の行は未配信のまま保たれた。未配信の新規結果、無効化した命令、結果本文・連番・結果IDの変更、失効したLease、同じClaimの後続試行がある場合は拒否した。
- `git diff --check` は成功した。

## Findings

- Runnerの `runtime/result.rs` では204受信後に結果を通知済みとして記録する。409のままでは結果が未通知として残るため、修正対象と判断した。[旧版との比較](../../../2026-12/03/20261203T095345Z-command-result-prior-claim.md)
- 旧版の未配信状態での受理は、認可と保存済み証跡がそろう再送に限られる。旧版には経路によって最新試行の選び方に差があり、前のClaimの試行番号を扱う修正は完全一致の再送に限定した。[未配信状態での比較](../../../2026-12/02/20261202T074507Z-workflow-replay-map-version-finalizer.md)
- 読み取り専用レビューを受け入れた。Jevの修正必要性は、通知への影響、未配信、過去Claim（指摘2・5・6）で `REQUIRED_FIX` だったが、いずれも確信度は閾値未満だった。比較記録の対象と現行のHTTP試験を照合し、2条件の修正と局所検証をCoordinatorが判断した。
- 指摘1・3・4は `UNRESOLVED`。参照実装からRunnerの通知規則、旧版で経路ごとに異なる試行比較、現行Claimの認可を確認し、追加修正の対象に含めなかった。指摘7の初回評価は `UNRESOLVED` で、候補だった正負の条件は上記のDB試験で確認した。[読み取り専用レビュー](../../../2026-12/04/20261204T165701Z-review-c5-exact-workflow-replay-consumer-slot-1-attempt-01.md)

## Follow-up

- 修正を含むStaging配布版での確認が残る。
