# migration-source-verdict-031 実行Summary

- Task: migration-source-verdict-031
- Worker: slot-1
- Attempt: 5ab072b8-3611-4b12-91e2-c2dfd517fb98
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:54:00.202Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較した。15ファイルすべてを取り上げたが、各責務と失敗時の副作用の全分岐、通常起動までの全呼出経路、旧データの扱いは照合し切れていないため、判定は保留とする。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定版を確認。旧版 26d945574c212d03804845a25b5774eaf7e9a23f、配布版 81a55d666c0e65ed38a42e63d2a3379bce7da1df。
- git show / git grep: 指定スコープ内の固定版ソースと呼出元を読み取り専用で調査。テスト実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/request/specification-intent-review-ingress.ts:17 | 配布:crates/awop-control-plane/src/request_specification_intent_question.rs:38、crates/awop-control-plane/src/runner_conversation_delivery.rs:340 | 旧 ingress は repository.save の REJECTED を返し、それ以外は review を返す。配布版は Runner conversation の review を transaction 内で保存し、決定に応じて後続処理する。拒否理由と重複時の戻り値の等価性には両 repository の全分岐の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/request/supervisor/requester-runner-supervisor-admission.ts:360 | 配布:crates/awop-control-plane/src 配下の Runner conversation・request 実装 | 旧版は dispatch 入力の閉じた形、project identity、Runner 状態と binding、restore generation の再認可を扱う。配布版で各条件と WAITING・拒否の対応を確認するには、発行時と結果受理時の認可経路を個別に追う必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:28 | 配布:crates/awop-control-plane/src/request_contract.rs、runner conversation 関連の探索範囲 | 旧版は CLARIFY／DRAFT command、proposal／waiting／failure result と schema・エラーを定義し、実行時 parse も持つ。配布版の契約形式と旧形式の読込・互換条件は未照合。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:205 | 配布:crates/awop-control-plane/src 配下の request・runner conversation 実装 | 旧版は認可後に WAITING または digest 付き command を作り、送信失敗と replay を記録する。配布版の送信失敗後の再送・重複時の副作用を確定するには、command outbox の発行と配送経路の照合が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:141 | 配布:crates/awop-control-plane/src/runner_conversation_delivery.rs:266 | 旧版は operation・restore generation・再認可・digest を replay 判定前に検査し、永続化失敗も記録する。配布版に結果配送処理はあるが、失効後 replay、重複 result ID、永続化失敗後の扱いを個別に照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/request/supervisor/requester-runner-supervisor.ts:112、src/control-server/request/request-production-composition.ts:640 | 配布:crates/awop-control-plane/src/main.rs:13、crates/awop-control-plane/src/runner_conversation_delivery.rs:340 | 旧版は dispatcher と result ingress を組み立て、旧 request production composition から生成される。配布版は Runner session と conversation delivery を持つが、全入口・依存注入・結果永続化までの対応を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/request/supervisor/supervisor-proposal-contract.ts:26、src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091 | 配布:crates/awop-control-plane/src/runner_workflow_replan.rs:38、crates/awop-control-plane/src/baseline_draft_content.rs:488 | 旧版は複数 proposal kind の閉じた schema と parse を実装する。配布版には用途別の検証が存在するが、clarifying、contract draft、task plan、evidence integration、replan、conflict review の全型と旧データの対応には各 parser の照合が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/request/supervisor/supervisor-proposal-validation-core.ts:603、src/control-server/request/supervisor/supervisor-proposal-validation-core.ts:1031 | 配布:crates/awop-control-plane/src/request_initial_plan_graph.rs、crates/awop-control-plane/src/runner_workflow_replan.rs:62 | 旧版は server snapshot の identity・contract range・参照と task plan graph を検証する。配布版の replan は保存済み evidence と command/result の一致を検証するが、旧版の全 proposal kind と参照検証の等価性には追加調査が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/request/supervisor/supervisor-proposal-validation.ts:240、src/control-server/request/supervisor/supervisor-proposal-validation.ts:408 | 配布:crates/awop-control-plane/src/runner_workflow_replan.rs:109 | 旧版は参照 reader から task・contract・evidence を materialize して server validation を呼ぶ。配布版は replan の evidence を DB から取得するが、各参照の不在・別 project・stale 時の処理と他 proposal kind は未照合。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/request/supervisor/supervisor-routing.ts:220、src/control-server/request/supervisor/supervisor-routing.ts:300 | 配布:crates/awop-control-plane/src 配下の Runner 選択・claim・session 実装 | 旧版は claim 前は requester、claim 後は active・未失効 claim の assignee Runner を選択し、project と binding の不一致を拒否する。配布版で両 phase の選択と拒否条件を証明する呼出経路が未確認。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/child-task-replan-lifecycle.ts:84、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-lifecycle.ts:444 | 配布:crates/awop-control-plane/src/runner_workflow_replan.rs:138、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:338 | 旧版は再承認時に稼働中 Task を transaction 内で WAITING にし、承認後に子・親と新 Task Plan の結合を進める。配布版は Worker proposal を Supervisor に送り別の replan を処理するが、旧 child reapproval のイベント・承認後結合の対応は未確認。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:301 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:101、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:338 | 旧版は authoritative snapshot、Serializable transaction、proposal reservation、再承認、重複・競合・永続化を組み合わせる。配布版で CHILD_TASK_REPLAN の入力検証と Supervisor への引渡しは確認できるが、同じ予約・承認・作成経路と失敗時の副作用を確認する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-errors.ts:1、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:349 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:301、crates/awop-control-plane/src/runner_workflow_replan.rs:80 | 旧版は snapshot 不在、parent 不在、assignee 不適格、依存不在、stale、再承認、永続化失敗を分類し、composition が拒否結果へ変換する。配布版に Rejected／Unmigrated はあるが、各エラーと予約の解放・残存の対応は未確認。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-persistence.ts:122 | 配布:crates/awop-control-plane/src/runner_workflow_replan.rs:168、crates/awop-control-plane/src/runner_workflow_task_proposal.rs:101 | 旧版は authoritative parent の再読込、依存存在確認、子作成、依存作成、親 scope 更新と WAITING 遷移を行い、stale や永続化失敗を送出する。配布版の別 replan は EXPLORE 子と依存を作るが、旧 proposal の子種別・scope・既存依存・親状態の全 mutation と rollback の等価性は未確認。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:425、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:752 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51、crates/awop-control-plane/src/runner_workflow_replan.rs:62 | 旧版は pending 再承認の復元と authoritative parent・実行・reservation の検証を行う。配布版は proposal の project・scope・worktree を検証し、replan source の保存済み evidence を照合するが、旧 pending payload／承認済み version の読込と各 stale 分岐の対応には追加証拠が必要。

## Follow-up

- 保留を解消するには、各旧分岐の呼出元から DB mutation・失敗時副作用までを、配布版の通常起動から同じ粒度で追跡する。特に旧 child replan の reservation、再承認、旧 pending data、承認後の親子 Task Plan 結合を確認する。
