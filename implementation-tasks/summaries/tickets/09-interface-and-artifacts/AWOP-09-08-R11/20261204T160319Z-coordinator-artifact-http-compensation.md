# AWOP-09-08-R11 Artifact登録失敗後の補償と再送

- Worker `coordinator`
- Attempt 手動実行
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-04T16:03:19Z

## 実行結果

Runnerの公開メッセージAPIで、Artifact本体の保存後に登録文またはCommitが失敗すると、失敗応答の時点で本体・Metadata・共有監査が残らない。原因を除いて同じ要求を送ると1件登録する。実DBがCommitした後、Control Planeへの成功通知だけを遮断しても、保持済みの本体・Metadata・共有監査は削除されず、同一要求の再送で重複しない。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存ローカルPostgreSQLの隔離DBで、`awop-db apply-local` と `awop-db check-local` により80件のMigrationを適用・照合した。検証後に隔離DBを削除した。
- `cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` は直接接続と、Commit成功通知を対象登録の1回だけ失う試験接続で各1件成功した。同じHTTP入口で、登録時の即時制約違反、Commit時の遅延制約違反、失敗後の再送、追加送信での暗号化済み本体の一致、監査件数を確かめた。
- `git diff --check` は成功した。

## Findings

- 事前の[実装・補償単体の確認](./20261203T144005Z-coordinator-rust-artifact-compensation.md)に、公開経路と実Commit通知の通信断の証拠を加えた。Root Causeは旧版から落ちていた補償前の永続状態再照会で、現行Rustの既存再照会を公開入口で確認した。
- Commit結果の遮断はローカル試験のみに加えた。製品の接続設定とCIの実行対象は維持した。

## Follow-up

- 配布版での再送は未確認。Project削除時の削除台帳は別の互換条件。
