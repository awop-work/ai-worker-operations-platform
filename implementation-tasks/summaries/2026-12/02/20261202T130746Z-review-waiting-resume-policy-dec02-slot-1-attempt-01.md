# review-waiting-resume-policy-dec02 実行Summary

- Task: review-waiting-resume-policy-dec02
- Worker: slot-1
- Attempt: 3c7822b3-939e-4cec-b921-5b68ef19b851
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:07:46.376Z

## 実行結果

固定版の読取りでは、旧 queue/waiting-resume.ts:15–26 の再開判定理由コードは10種類で、待機理由そのものではない。待機理由は task-state-lifecycle.ts:20–29 の8種類。旧版の durable な解除条件は waiting-task-authoritative-state.ts:156–202 にあり、DEPENDENCYは依存先が1件以上あり全件DONE、CONFLICTは再判定許可、HUMAN_GATEは1件以上かつ全件APPROVED、ANSWERはCLI判断回答または質問1件以上が全件RESOLVED、RUNNER_RECONNECTは接続中Session、CONTRACT_REAPPROVALは計画READY・依頼APPROVED、QUEUEとINTEGRATION_CONFIRMATIONは再開不可。全理由でLease解放と未解決Blockerなしを要する。Rustの receipt_waiting_admission.rs:33–55 と runner_task_resume.rs:82–150 はこれらをSQL、競合判定、回答照会に分ける。既存記録 resume-claim-and-waiting-events.md はClaim WAITINGと再接続時の次担当者の差、および他6理由85条件の一致を報告しており、原因を再認定していない。
旧単独関数は不正待機情報、再開不可、Lease、担当者、実行ID、Runner、Session、他タスク実行中、最新条件確認、Runnerオンラインを順に判定し、DEFERRED・個別理由・例外を返す。Rust通常経路は同じ単独関数契約を公開せず、多くを EXECUTION_NOT_RESUMABLE に集約する（runner_task_resume.rs:67–150）。旧 queue-scheduler.ts:35–106 は他タスクが動作中なら停止せず待機し、Rust runner_task_receipt.rs:251–286 はRunnerのSTARTING/RUNNINGや未解放Lease付きWAITINGを照会して空き判定する。旧 task-state-transition.ts:303–306,336–371 は期待版と現在版、実行ID、再開許可、担当者を検証する。Rustは再開時にロックしたタスク版と実行試行番号を読み、加算して保存・START記録に使用する（runner_task_resume.rs:8–10,54,156–158,203–229）。外部から渡した期待版との同一性を検証する単独判定は当該通常経路には見当たらないが、入口の契約差を欠陥と断定する証拠はない。
旧の各再開イベントという独立したイベント定義は指定ファイルに確認できず、イベント別の完全照合は未完了。必要な判定入力は待機情報と解除事実、Lease・Claim・実行／Session・Runner、担当者と権限、契約版・Task版・Restore Generation、依存先／Blocker／Gate／回答、他の実行状態、最新条件確認である。

## 変更Path

- なし

## 検証

- git show 26d9455:<旧ソース>、git show 81a55d6:<Rustソース>、git grep、および指定parity記録の読取り: 固定コミットのソースを静的に比較。既存の比較記録を参照したが、今回の実行試験、HTTP経路、DB状態や競合の再現は行っていない。Gitは一時キャッシュ作成警告を出したが、対象コミットとソースの読取りは成功した。

## Findings

- なし

## Follow-up

- イベント別照合を完了するには、対象とする「再開イベント」の定義または原典パスを指定してください。
