# review-current-execution-consumers-dec03ap 実行Summary

- Task: review-current-execution-consumers-dec03ap
- Worker: slot-1
- Attempt: d3e210a8-350e-48df-90b9-f6df476b1d85
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:02:08.191Z

## 実行結果

旧26d9455とRust 81a55d6の呼出経路を既存実測と照合した。3ファイルそれぞれについて公開動作の確認条件を特定し、通常起動から到達しないexportを区別した。新たな実測は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両コミットをローカルで確認した。Gitは一時キャッシュ作成に関する警告を出したが、履歴の読取りは成功した。
- git show / git grep と parity記録の読取り: 対象export、旧製品の呼出元、Rustの関連処理、既存の旧・Rust比較結果を確認した。

## Findings

- 報告（未検証）: 【観測・execution-validity.ts】evaluateWaitingResumeConditionsとevaluateWaitingResumeExecution／evaluateRestoreWaitingResumeBeforeRebindは待機再開処理から到達する。既存の実測条件として、依存タスクがDONEでClaimがWAITINGの場合、旧版は再開してSTART命令を保存する一方、Rustは候補0件でEXECUTION_NOT_RESUMABLEとなる。これは再開経路全体の結果であり、個々のvalidatorだけを原因と確定するものではない。根拠: src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:149,613、src/control-server/workflow/execution-management-read.ts:402、docs/migrations/rust/2026-11-30-parity/resume-claim-and-waiting-events.md、resume-claim-states.tsv。
- 報告（未検証）: 【観測・execution-validity.ts】isExecutionResultAuthorizationStatusは通常の結果認可から使われる。既存HTTP実測では現在のLeaseだけが期限切れの結果再送は両版とも409で、保存状態は不変だった。これは結果受付全体の観測であり、この関数単独の同値性を示すものではない。根拠: src/control-server/persistence/command-outbox/command-result-authorization.ts:534、docs/migrations/rust/2026-11-30-parity/workflow-result-replay-http.tsv。
- 報告（未検証）: 【観測・execution-management-read.ts】readWaitingResumeConditionsInTransaction、recheckWaitingResumeConflictInTransaction、および通常・復元前rebindの再開読取りは製品経路に呼出元がある。最小の既存確認条件は、Claim WAITING・依存タスクDONEの再開で、旧版の保存結果とRustの候補選択が異なる上記条件である。根拠: src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:517,613、src/control-server/task-assignment/task-state-repository.ts:1062、docs/migrations/rust/2026-11-30-parity/resume-claim-and-waiting-events.md。
- 報告（未検証）: 【観測・waiting-lease-release.ts】releaseWaitingLeaseAfterSafeStopResultInTransactionはRunner結果受付とQueue経路から呼ばれ、releaseWaitingLeaseInTransactionへ委譲する。既存HTTP・DB実測の最小条件はRUNNER_CLI発行のSTARTに対する安全停止初回送信で、両版とも204、結果1件、命令ACKNOWLEDGED、Lease RELEASEDだった。一方、WEB_SELF_RECEIPTでは旧204・RELEASEDに対しRust409・HELDという差が記録されている。Rust側には安全停止のキュー処理と版を条件とするLease更新がある。根拠: src/control-server/runner-transport/task-transport.ts:2942、src/control-server/task-assignment/queue/waiting-lease-release.ts:564,670、crates/awop-control-plane/src/runner_result_safety.rs:43,237、docs/migrations/rust/2026-11-30-parity/waiting-stop-http-and-db.tsv。
- 報告（未検証）: 【通常呼出元の区別】evaluateWaitingExecutionValidityには通常呼出元が見つからなかった。evaluateExecutionValidityとreadCurrentExecutionOutcomeはcreateExecutionManagement経由で呼ばれるが、そのfactoryの呼出元は旧テストのみだった。readCurrentExecutionもテストのみ、invalidateExecutionsForRestoreGenerationは通常呼出元もテスト呼出元も確認できなかった。これらの独立した内部入口を、そのまま公開製品動作の未移植と判断する根拠はない。根拠: src/control-server/workflow/execution-management.ts:82,123、src/control-server/workflow/execution-management-read.ts:657,775,793、docs/migrations/rust/2026-11-30-parity/source-symbol-uses.tsv、historical-module-paths.md。
- 報告（未検証）: 【未解決】既存記録は各製品経路の指定条件を観測したもので、3ファイルの全入力・競合条件の完全な同値性を証明するものではない。case-oracles.tsvの対象行は旧テストの照合対象を列挙したものであり、それ自体をRustとの実測一致として扱っていない。

## Follow-up

- なし
