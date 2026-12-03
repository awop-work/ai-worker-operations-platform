# migration-source-verdict-039 実行Summary

- Task: migration-source-verdict-039
- Worker: slot-3
- Attempt: 99e41528-7209-4030-8afa-bb7388f4b228
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:56:32.811Z

## 実行結果

固定版 26d945574c212d03804845a25b5774eaf7e9a23f と 81a55d666c0e65ed38a42e63d2a3379bce7da1df をソース比較した。6ファイルすべてについて主要な対応先または差分を確認したが、状態遷移・DONE・失敗時処理の全分岐の照合は完了していない。

## 変更Path

- なし

## 検証

- git show -s --format=%H 26d9455 / 81a55d6: 両固定コミットの存在と完全SHAを確認。
- git show および git grep: 指定6ファイル、配布Rust側の関連実装と一部呼出元を読み取り専用で確認。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 一部欠落 | 旧:src/control-server/task-assignment/task-state-lifecycle.ts:33 | 配布:crates/awop-control-plane/src/task_state_store.rs:7 | 旧WAITING検証はnextOperatorにSUPERVISORを許容するが、Rustのvalid_waiting_infoは許容しない。既存のSUPERVISOR待ちデータはresumeの検証や受領時の待機判定で拒否される。reasonとreleaseActionの対応、文字列制約などはRustにもある。
- 報告（未検証）: 1 | 保留 | 旧:src/control-server/task-assignment/task-state-lifecycle.ts:484 | 配布:crates/awop-control-plane/src/browser_integration_confirm.rs:294、crates/awop-control-plane/src/runner_workflow_explore_done.rs:67、crates/awop-control-plane/src/workflow.rs:121 | REVIEWとWAITING間の制約、Explore／ImplementationのDONE条件、必須Artifactと履歴連続性の各分岐について、対応する全Mutationと呼出元の照合が未完了。各入口から条件評価、Artifact集計、履歴保存までの証拠が必要。
- 報告（未検証）: 2 | 対応確認 | 旧:src/control-server/task-assignment/task-state-repository.ts:1089 | 配布:crates/awop-control-plane/src/task_state_store.rs:33、crates/awop-control-plane/src/runner_task_events.rs:158 | 実行中Executionの確認、Taskのバージョン条件付きWAITING更新、ExecutionのWAITING化と状態履歴追加がある。配布のenter_waitingはRunnerイベントなどから呼ばれる。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/task-assignment/task-state-repository.ts:1014、1237、1509 | 配布:crates/awop-control-plane/src/restore.rs:209、crates/awop-control-plane/src/claim_reservation.rs:299、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:137 | DONE時の条件・Artifact確認、復元時の履歴、cancel、状態／工程履歴、競合時の最大3回のSerializable再試行および失敗時のロールバックについて、各配布呼出経路の同等性は未確定。Mutationからトランザクション境界と失敗返却までの証拠が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/task-assignment/task-state-transition.ts:76、266 | 配布:crates/awop-control-plane/src/task_state_store.rs:33、crates/awop-control-plane/src/runner_task_resume.rs:58、crates/awop-control-plane/src/claim_reservation.rs:299 | 旧版はTask種別ごとの表示状態・内部工程の遷移表、操作者、version、Execution一致を共通検証する。Rustには個別操作の状態・version条件があるが、全遷移と拒否時の副作用を照合できていない。各遷移の実際の入口とDB更新条件が必要。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/control-server/task-assignment/waiting-execution-mode.ts:4 | 配布:crates/awop-control-plane/src/runner_task_resume.rs:8、crates/awop-control-plane/src/runner_task_receipt.rs:355 | 旧分類はWAITINGをそのまま受け、INVALIDATEDは現在と異なるgenerationならRESTORE_REBINDとする。Rustのresumeは同generationのWAITINGと、旧generationが現在より小さくfinished_atのあるINVALIDATEDを対象とする。未来generationのINVALIDATEDは旧分類と異なり対象外で、追加条件もある。resumeは受領処理から呼ばれる。
- 報告（未検証）: 5 | 対応確認 | 旧:src/control-server/task-assignment/web-receipt-provenance.ts:4 | 配布:crates/awop-control-plane/src/browser_task_receipt.rs:31、crates/awop-control-plane/src/runner_lease_command.rs:207、484 | project・task・actor・versionから決定的なoperation IDを作成し、固定フィールド、actor、binding、START、schema、派生IDとpayload digestを配布時に検証する。Rustのreceipt_commandはcommand変換処理から呼ばれる。
- 報告（未検証）: 6 | 対応確認 | 旧:src/control-server/task-assignment/web-self-task-receipt.ts:22、73 | 配布:crates/awop-control-plane/src/browser_task_receipt.rs:81、124、crates/awop-control-plane/src/browser_assignment_change.rs:283、317 | 再送時のgeneration・Execution・Claim・担当者・権限確認、単一Runner／CLI候補の選択、Claim予約、START commandと受領監査の保存がある。Browser assignment handlerが同一トランザクションで呼び、成功時にcommitする。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/task-assignment/web-self-task-receipt.ts:151 | 配布:crates/awop-control-plane/src/browser_task_receipt.rs:198 | 旧版はTaskGroupのcontractVersionIdを優先し、なければPlanの承認版を使う。Rustの当該取得はPlanの承認版のみを読む。TaskGroup版が異なる状態で受領可能か、eligibilityと後続の契約検証を含む証拠が必要。拒否・保存のいずれになるかは未確定。

## Follow-up

- 1〜3の保留分について、全状態・工程遷移、DONEとArtifact、cancel、復元、競合再試行を各本番入口からDB Mutationと失敗時の副作用まで照合する。
- 6のTaskGroup契約版とPlan承認版が異なる場合の受領可否と保存される契約版を、固定版のeligibilityおよび後続検証から確認する。
