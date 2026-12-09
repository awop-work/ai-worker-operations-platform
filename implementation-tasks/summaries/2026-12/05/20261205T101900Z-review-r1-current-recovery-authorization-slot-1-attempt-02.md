# review-r1-current-recovery-authorization 実行Summary

- Task: review-r1-current-recovery-authorization
- Worker: slot-1
- Attempt: 608371ef-2edd-4226-9c1f-67033ad383da
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T10:19:00.818Z

## 実行結果

現行の typed CLI task read は同一 Finalizer operation の Git 結果を返さないため、これだけでは通常の復旧中に UNKNOWN を非変更の観測結果へ収束できません。hold を維持する必要があります。recovery_session 本体は指定された read scope に含まれないため、呼び出し内部の追跡は未完了です。

## 変更Path

- なし

## 検証

- 指定された Runner・Control Plane・Ticket のソースを読み取り専用で確認: Runner HEAD 1699715a3367d5f2b5e7314d115b98911a1da718、Control Plane HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8。両方の対象範囲に未コミット差分があるため、結論は HEAD 単体ではなく確認時の作業ツリーに対するものです。テストや外部操作は実行していません。

## Findings

- 報告（未検証）: 観測: Runner の crates/awop-runner/src/runtime.rs:301-334 は recovery_pending 中に受付を閉じ、recovery_session::load と status を呼び、CANCELED の場合に cleanup を試みます。recovery/reconnect.rs:142-185 の RecoveryAuthorization は、現在の runner・新 session・generation・project・owner と対象 task を照合した typed read から task status を取り出します。成功した read 自体は lease ではありません。
- 報告（未検証）: 観測: Runner の crates/awop-runner/src/transport/cli_task_read.rs:228-254 は version 1 の RUNNER_CLI_TASK_READ_REQUEST を /api/runner/v1/tasks/read に送り、request に対応する結果を検証します。operationId は read request の識別子として送られますが、Finalizer の operation を指定する専用フィールドはありません。同ファイル:197-216、361-408 は送信前後に現在 session と registration を検査します。
- 報告（未検証）: 観測: Control Plane の crates/awop-control-plane/src/runner_task_read.rs:91-131、189-215 は接続中 session、device credential、owner、active runner binding と TASK_RECEIVE 権限を検査します。同ファイル:220-240、301-303 の問い合わせと返却項目は taskId、displayName、task status、eligibility です。Git operation、execution、Finalizer result、commit SHA や remote head の結果は含まれず、同一 operation の authoritative な Git 結果を証明できません。
- 報告（未検証）: 観測: crates/awop-runner/src/recovery/reconnect.rs:280-302 は Git 状態、journal、および external_confirmed の検査後にだけ新 execution を割り当てます。crates/awop-runner/src/runtime/installed_finalizer.rs:83-111 は UNKNOWN を通常の保存済み結果の再送対象から除外し、同ファイル:305-310 は recovery_pending 中に Finalizer lane を進めません。
- 報告（未検証）: 観測: Control Plane の crates/awop-control-plane/src/runner_finalizer_queue.rs:199-217、239-265、291-353 では Finalizer claim に TASK_EXECUTE、repository binding、現在の execution/session/generation と snapshot が必要で、claim 自体は queue を変更します。結果配送も同ファイル:382-435 で operation、command digest、runner/session/generation を検査し、既存結果とは完全一致のみ duplicate とします。Task read の TASK_RECEIVE 認可や task status は、これらの ownership を代替しません。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_task_liveness.rs:386-410 は execution に結びつく active claim、binding、TASK_EXECUTE、session/generation と lease 状態を検査します。Task read を成功させても、この lease 条件を満たしたことにはなりません。
- 報告（未検証）: 観測: crates/awop-runner/src/runtime/operations.rs:10-51 には保存済み UNKNOWN を維持しつつ新たな成功観測を配送する helper がありますが、それ自体は通常の installed recovery における観測元や配送認可を証明しません。過去の指定 Summary が報告する fixture 成功も、その接続の実証ではありません。
- 報告（未検証）: 提案: Git mutation の再実行や lease・session の変更を前提にせず、同一 operation の実状態を観測し、現在の ownership と結果配送を検証できる経路が確認されるまで UNKNOWN を保留してください。既存 task read の status や request operationId から Git の成否を推定してはいけません。

## Follow-up

- crates/awop-runner/src/runtime/recovery_session.rs を read scope に追加し、status の実際の read 呼び出しと通常の resume 経路を確認してください。必要な正本要件または過去の hold・report review が別に存在する場合は、その対象も明示してください。
