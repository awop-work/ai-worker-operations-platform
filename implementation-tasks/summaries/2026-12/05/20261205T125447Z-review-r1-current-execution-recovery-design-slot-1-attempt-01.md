# review-r1-current-execution-recovery-design 実行Summary

- Task: review-r1-current-execution-recovery-design
- Worker: slot-1
- Attempt: d598c86d-835a-4c62-a24a-fdd7f3501b79
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:54:47.235Z

## 実行結果

既存のローカル観測Portと現行SessionのGit報告Ingressは存在するが、再接続後の新Executionによる観測を旧Finalizer行の解決として記録する契約と接続は確認できない。旧Result deliveryの認可条件を緩めず、旧操作の読み取り専用照合と新Executionからの観測報告を明示的に結び付ける拡張が必要である。

## 変更Path

- なし

## 検証

- 指定されたローカルRead Scopeのソースと要件の静的調査: 実施。ファイル変更、ネットワーク接続、Git書込み、DB操作、Runner実行、過去のfixture test再実行は行っていない。

## Findings

- 報告（未検証）: 観測済みの事実: RunnerのGitEffectsにはlocate_commit、remote、pull_requestsの読み取りPortがある。remoteは対象Bindingを検査し、対象refに限定したls-remoteを実行する。Recovery::observe_gitはCheckpointとWorktreeの照合用であり、それだけでは旧FinalizerのRemote結果を確定しない。参照: awop-runner/crates/awop-runner/src/repository/system_worktree/finalizer/remote.rs:168、awop-runner/crates/awop-runner/src/recovery/local.rs:200。
- 報告（未検証）: 観測済みの事実: Control Planeには現行Sessionの /api/runner/v1/tasks/messages のgit-operation-report系IngressとFinalizer deliveryがある。前者は認証、payload digest、現行Execution・Claim・Lease・Project・Repository Binding等を確認してGit報告を保存または監査するが、旧Finalizer行を解決する処理は確認できない。後者は旧行のSession・Generation・Executionとの一致を要求するため、新Sessionから旧行への通常deliveryは拒否される。参照: awop-control-plane/crates/awop-control-plane/src/runner_task_liveness.rs:105、:238、:376、および runner_finalizer_queue.rs:388。
- 報告（未検証）: 観測済みの事実: RESUMEはpreviousExecutionIdを使い、旧Sessionの終了、旧Leaseの解放、現在の競合解消などを確認して新Lease・新Executionを作る。これは旧操作結果の観測契約ではない。Runner側の保存Result再送は同一Sessionに束縛され、UNKNOWNは新たな観測が必要として除外される。旧Session結果のreclaimed resendコードは存在するが、Control Planeの現行Executionに対するclaimが前提であり、今回の旧Execution行への経路として成立する証拠はない。参照: awop-control-plane/crates/awop-control-plane/src/runner_task_resume.rs:58、awop-runner/crates/awop-runner/src/runtime/installed_finalizer.rs:79、:123、:151。
- 報告（未検証）: 区別すべき結果: 対象・内容・履歴が一致する完了は実際のCommit、Remote refまたはPRの照合から確認する。未実行は、単に現在refやPRが存在しないだけでは過去に実行されなかった証明にならないため、信頼できる開始前Journalと副作用境界の証拠を含めて判定する。競合、変更されたref、複数候補、証拠不足、Remote利用不能は未解決とし、後続Git書込みを行わない。どの観測が各操作の未実行を十分に証明するかは未確定である。
- 報告（未検証）: 不足契約: 新Executionと新Sessionを認証主体とする報告に、旧operationId、旧Execution ID、旧Session ID、旧restore generation、Project・Repository・Task、旧snapshotId、command digestと対象、観測ID・観測結果・照合根拠を関連付ける明示的な意味づけが必要。既存Finalizer Resultはcommandへの一致とSUCCEEDEDまたはSAFE_STOPPEDを表すが、新旧Executionの因果関係や、観測済み未実行という結果を表現しない。既存git-operation-reportは現在のExecutionとoperationの監査・outbox用で、旧行の条件付き解決を行わない。参照: awop-protocol/crates/awop-protocol/src/rules/runner/finalizer.rs:190、awop-control-plane/crates/awop-control-plane/src/runner_task_liveness.rs:238。
- 報告（未検証）: 提案: 現行Sessionのgit-operation-reportを拡張することを第一候補とし、旧操作への参照と観測種別を検証する専用payloadを追加する。再接続時は旧処理の停止とCheckpoint・Journalの整合確認、正式な新Execution取得後に、旧commandを読み取り専用で照合し、新Executionから報告する。サーバーは旧行をロックし、保存済みcommand・digest・対象・snapshot・旧Generationと、現行Runner・明示Assignee・Membership・TASK_EXECUTE・Binding・Task・Lease・競合を同一Transactionで照合する。観測IDとdigestを永続化し、同一再送は冪等、同一IDの異なる内容と競合する観測は拒否する。旧Executionの更新を受理する経路や旧Git書込みの再発行は設けない。
- 報告（未検証）: Result行の制約: runner_finalizer_commandsはProject内のoperationIdを一意にし、CLAIMEDからDELIVEREDまたはSAFE_STOPPEDへの結果保存とresultId・digestの整合を要求する。既存resultIdは同じ結果の重複判定に使えるが、新たな観測者の識別や未実行証明を単独では保存できない。旧行のSessionやExecutionを新しいものへ上書きすると出自を失う。既にREMOTE_STATE_UNKNOWNが保存された場合も、通常deliveryは異なるResultをOPERATION_RESULT_MISMATCHとして拒否する。観測記録と旧行の解決状態を別途表現する設計が必要であり、架空のSAFE_STOPPED / OPERATION_ID_MISMATCHを生成してはならない。参照: awop-control-plane/prisma/migrations/00000000000049_awop_09_19_c11_finalizer_command_queue/migration.sql:33、:68、および crates/awop-control-plane/src/runner_finalizer_queue.rs:388。
- 報告（未検証）: Drainの成立条件: 現行GenerationのPENDING／CLAIMED、REMOTE_STATE_UNKNOWN、成功済みで未処理のcontinuationがすべて解消され、他のカウンターも0でなければならない。成功観測を記録するだけでは、旧Snapshot・旧Executionに束縛されたcontinuationが現行の検証Fenceを通らない可能性がある。安全なcontinuation完了または明示的な不実行・保留の処理と、Drain判定上の解決表現を設計し、実DBで証明する必要がある。未知の結果を排出対象から単に除外しない。参照: awop-control-plane/crates/awop-control-plane/src/bin/awop-db.rs:160、runner_workflow_finalizer_recovery.rs:31、:120。
- 報告（未検証）: 検証マトリクスの提案: AC-08の同一Runner・新Session／新Execution、旧Executionと失効Credentialの拒否、正規Assignee以外・Viewer・Membership失効・TASK_EXECUTE失効・Project越境・Repository Binding失効の拒否、競合・Task状態変更・Snapshot／Generation不一致、同一観測再送と異なる内容の衝突、完了確認・確証ある未実行・未解決、Remote利用不能・ref変化・複数PR、並行報告と権限失効競合、旧Git writeが0回であること、continuationと全Drainカウンターを専用PostgreSQL統合試験で確認する。要件根拠: ai-worker-operations-platform/requirements/12-acceptance-scenarios.md:59、:83、:169、:310、および requirements/05-local-runner.md:119、:141。

## Follow-up

- 実装前に、各操作について「未実行」を証明できるJournalと外部観測の条件、および解決後に旧continuationを処理するか安全に停止するかを確定する。
- 既存Ingressの拡張に必要なProtocol schema、永続化形式、Migration、Drain条件とProduction wiringを同じ変更範囲で設計し、専用DBの統合検証を行う。
