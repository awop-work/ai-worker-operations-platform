# AWOP-04-13-C4 初期計画のキュー競合時に取引を作り直す

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T03:39:03Z

## 実行結果

通常の初期計画配送で、キュー容量を確認するための更新ロックが取得できない場合に、認証済み取引をロールバックする。別の短い取引でロックを待ち、その取引を終了してから認証、容量、計画の再送を照合し直す。待機は最大5秒で、解除後も復元世代が同じことを確認する。

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_claim.rs`
- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `crates/awop-control-plane/src/request_initial_plan_store.rs`

## 検証

- 既存の隔離PostgreSQLで `initial_plan_last_slot_wait_releases_generation_share` と `stores_initial_graph_queue_and_conflict_in_one_transaction` の2件が成功。いずれもRustの実DB試験として実行した。
- 相手が共有ロックを保持している間に待機し、確定・取消しの双方で解放後に進むことと、復元世代が異なる場合の拒否を確認した。
- `git diff --check` と変更した配送ファイルの整形検査が成功。

## Findings

- [初期計画のWorkflow投入](../../../../04-workflow/tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md)は、認証時の共有ロックを保持する。今回の変更は、容量用の更新ロックの競合だけを待機対象にする。

## Follow-up

- 公開HTTPから2取引で実際に最後の枠を争わせ、先行取引の確定・取消し後の容量判定と、重複・部分保存がないことを確認する。
