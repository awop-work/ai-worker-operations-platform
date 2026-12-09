# AWOP-06-01-I1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／担当解除後の受領再送
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:54:42Z

## 実行結果

認証済みRunnerでタスクを受領し、同じ要求の再送が元のExecutionを返すことを確認した。認証済みの担当解除を行った後の再送は `OPERATION_STALE` となり、解除済みの実行、Claim、Lease、予約と元のキュー状態を保持した。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs` の既存DB統合試験。製品側の再送処理は既存実装を使用した。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、`cargo test --locked --offline -j 2 -p awop-control-plane --lib receipt_dependency_versions_match_legacy_eligibility -- --ignored --quiet` は1件成功、失敗・skipなし。
- 既存のローカルPostgreSQLに隔離DBを作り、Migration 80件を適用・照合した。試験後に隔離DBを削除した。

## Findings

- 要件6のTask受領は、解除した受領の再送による復活を禁じる。旧 `26d9455` の `src/control-server/task-assignment/cli-task-receipt-production.ts` は、命令の失効状態を再送判定に使わず、元のExecutionを `DUPLICATE` として返し得る。Runner旧版 `84ab9b8` の `src/runtime/cli-task-coordinator.ts` は拒否以外の受領結果からExecutionの紐付けを得るため、Rustの失効通知を維持する。
- HTTP試験で担当解除後のTaskは担当者なしのREADY、キューはQUEUED、命令とExecutionはINVALIDATED、ClaimはCANCELED、Leaseと予約はRELEASEDとなった。再送前後の状態と件数は一致した。

## Follow-up

- 修正を含む配布版で同じ受領と再送を確認する。依存の版違いのローカル検証は既存記録を参照。[依存版の検証記録](./20261203T223514Z-coordinator-rust-dependency-http.md)
