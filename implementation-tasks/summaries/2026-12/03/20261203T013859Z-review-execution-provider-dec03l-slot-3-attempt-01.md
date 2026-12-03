# review-execution-provider-dec03l 実行Summary

- Task: review-execution-provider-dec03l
- Worker: slot-3
- Attempt: 0d82d841-35fc-4a64-8ef5-b08781d64880
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T01:38:59.210Z

## 実行結果

固定旧版 84ab9b8 と Rust 版 f25d5bc を読み取り、権限の開始時判定・途中再読と ingress の主な実行経路を確認した。8つの ingress 利用値それぞれの同一入力による Rust 側結果は特定できていないため、比較は部分完了とする。

## 変更Path

- なし

## 検証

- git show / git grep による固定版ソースと既存試験の読み取り: 実施。テストや実装は実行していない。作業ツリーに既存差分があるため、比較には指定コミットの内容を使用した。
- docs/migrations/rust/2026-11-30-parity の既存照合結果の読み取り: 実施。失効監視の単独比較と Rust VM fixture の既存結果を確認した。

## Findings

- 報告（未検証）: 【task-execution-provider-permission-input.ts】旧製品の gate preparation は AI_CLI に prepareProviderPermission を呼び、失敗を execution-authorization-denied に正規化する（84ab9b8:src/execution/task-execution-gate-preparation.ts:131、同:139）。入力は projectId、runnerOwnerUserId、providerId、adapterId、accountId、snapshot と任意の decision で、projectId を実行 scope と照合し、snapshot を gate に渡す（84ab9b8:src/execution/task-execution-provider-permission-input.ts:138、同:196、同:245）。実行中の readCurrent 要求はこの5識別子と開始時 snapshot の policyVersion・policyVersionKey を渡す。返された現在 snapshot は gate で再判定し、5識別子、2つの permission ID、2つの版、版キーを開始時と比較する（同:285、同:299、84ab9b8:src/execution/task-execution-provider-permission-revocation.ts:130）。既存の単独照合では一致のみ続行可で、project版変更、owner版変更、別アカウント、拒否、削除、読取エラーは続行不可。ただし旧通常構成にも監視・保存先の注入は見つかっていない（docs/migrations/rust/2026-11-30-parity/map-message-and-provider-revocation.md）。旧試験 awop-05-08-runner-boundary-composition.test.ts:314 は accountId が異なる decision に対し DISABLED / execution-authorization-denied、起動0回を確認する。Rust f25d5bc:crates/awop-runner/src/execution/ingress.rs:234、同:374 はエンベロープを digest 用に保持し、installed_vm_task.rs:178、同:301 は AI_CLI や権限エンベロープ付き入力を scope 解決前に除外する。既存 fixture vm_fixture.rs:209 は AI_CLI を起動不可と確認する。したがって Rust の同じ入力は権限判定や途中再読まで到達しないが、この旧試験入力について外部応答の理由文字列は確認できていない。
- 報告（未検証）: 【runner-task-ingress-parsing.ts】旧 buildTaskExecutionInput は taskId、kind、command、args、executionScope、任意の providerPermissionEnvelope、任意の workerEventSink、worktree を生成し（84ab9b8:src/execution/runner-task-ingress-parsing.ts:747）、通常経路はこれを taskExecutionBoundary.execute または workflow dispatcher に渡す（84ab9b8:src/execution/runner-task-ingress.ts:747）。その前に resolver と repository binding producer は sessionId、taskId、executionId、projectId、repositoryId、kind、command、args、record を受け取る（同:639、同:686）。Rust の ingress は taskKind、command、args、workflow、権限エンベロープと identity を検査し、REPOSITORY_COMMAND に権限エンベロープがあれば InvalidTask とする（f25d5bc:crates/awop-runner/src/execution/ingress.rs:225、同:262）。配布 VM host は AI_CLI、workflow、権限エンベロープを受ける task payload を除外し、REPOSITORY_COMMAND でも指定コマンドと引数条件を要求する（f25d5bc:crates/awop-runner/src/runtime/installed_vm_task.rs:178、同:301）。既存試験 vm_fixture.rs:209 は AI_CLI 不可と署名済み repository command 可を比較するが、旧の8出力値ごとの入力・呼出先・Rust の理由と実行可否を個別に照合した試験ではない。

## Follow-up

- 権限入力の残り: 旧 decision 不一致の試験入力を配布 Rust の受信入口に渡した際の応答理由、および監視・保存先を注入できる製品経路の有無を確認する。現在の証拠は host が対象 AI_CLI を除外することまで。
- ingress の残り: taskId、kind、command、args、executionScope、providerPermissionEnvelope、workerEventSink、worktree の各値について、同じ入力と前提を固定し、Rust の受信・scope 解決・worktree・実行先の結果と理由を個別に観測する。特に callback と worktree は wire 入力と同一視できず、対応する host 側の注入条件が必要。
