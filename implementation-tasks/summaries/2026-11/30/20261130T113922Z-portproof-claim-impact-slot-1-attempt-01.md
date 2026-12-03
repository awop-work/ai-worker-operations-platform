# portproof-claim-impact 実行Summary

- Task: portproof-claim-impact
- Worker: slot-1
- Attempt: 7ab7e07d-cb1a-4a44-b3e2-25cd45dc1238
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:39:22.763Z

## 実行結果

旧実装とRust実装はいずれも通常のclaim処理中に保存済みResultの再開を待ってからcommandを検索する。Rustの5秒周期処理も別途存在するため、最初のpollが必ずEMPTYになるとはいえない。指定範囲外のRust統合試験と正式要件は確認できていない。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455、81a55d6 の指定読取範囲: 静的に確認。テストは実行していない。

## Findings

- 報告（未検証）: 旧26d9455: src/control-server/runner-transport/task-transport.ts:1112-1139 のclaimはoutbox.claimNextをawaitし、production compositionの同ファイル:3570-3572では先にresumeTaskWorkflowContinuationsをawaitしてから実際のclaimNextを呼ぶ。これは同じpollに同期した再開である。
- 報告（未検証）: 旧実装の src/control-server/workflow/task-workflow-production-continuation.ts:623-675 は、対象runner/sessionの未続行の確定Resultを最大100件選び、保存commandとoperation resultの認可、stage検証と内容照合を行い、Serializable transaction内でcontinueTaskWorkflowInTransactionを呼ぶ。対象TaskはIN_PROGRESS、ExecutionはSTARTINGまたはRUNNINGであり、同ファイル:65-94の最新Execution、現在の契約、owner、未失効Leaseなどの検証も通る必要がある。失敗した候補は保持され、例外は個別に吸収される。
- 報告（未検証）: 同ファイル:478-514のEvaluator PASS経路は保存Validationからserver-owned receiptを再発行し、現在のImpactが未検証などの場合、既存review commandがなく、readWorkflowImpactContextが非nullならappendStageでSUPERVISION / IMPACT_REVIEWをoutboxに追加する。contextがnullなら追加せずResultを未続行のまま保持する。appendStageは同ファイル:97-149でcommandを保存する。
- 報告（未検証）: 旧試験 tests/integration/awop-04-13-result-continuation.test.ts:327-330, 371-390 はPASSを保存した後にCURRENT MapとPLANNED Impactを作り、381行の通常claimがSUPERVISION / IMPACT_REVIEWを返すことを検証する。続けてImpactがPLANNEDのまま、SnapshotとFinalizer待ちEvidenceが未作成であることも確認する。試験は環境条件によってskipされる。
- 報告（未検証）: Rust 81a55d6: crates/awop-control-plane/src/runner_task_command_claim.rs:282-316, 329-337 はSTOP優先laneの後、通常laneでpending_for_claimを取得し、transactionをcommitしてresume_for_claimをawaitし、再認証後にclaim_nextを実行する。従って要求時再開は非同期taskに投げっぱなしではなく、同じHTTP poll内で待機する。復旧候補ごとの失敗は runner_workflow_recovery.rs:125-132 で無視される。
- 報告（未検証）: Rustの runner_workflow_recovery.rs:94-107 は現行restore generation、同runner/session、IN_PROGRESS Task、未終了のSTARTING/RUNNING Execution、未続行の確定workflow Resultを最大100件選ぶ。recoverは同ファイル:11-83で保存Resultとcommandを照合し、接続中Runnerを確認してexplore::acceptを呼ぶ。runner_workflow_explore_continuation.rs:369-387 はPASSからsnapshot::activateを呼び、Pendingかつcontextが存在すれば未保存のIMPACT_REVIEWをappendし、Evaluatorは未続行のままにする。ACTIVE_WORKFLOWの認可・最新契約・Lease等の条件は同ファイル:47-107にある。
- 報告（未検証）: RustのImpact contextは runner_workflow_impact_context.rs:40-89 に従い、ACTIVE repository上のCURRENT Impact Mapが一つで、generationとbase commitが一致し、対象Mapに有効なPLANNED Impactが必要。MapなしまたはPLANNED ImpactなしはNoneとなりreviewを発行しない。不整合なMapやImpactは拒否される。検証済みImpactのproofが有効なら snapshot::activate はreview発行ではなくSnapshotを有効化する（runner_workflow_verified_snapshot.rs:230-248）。
- 報告（未検証）: Rustの周期復旧は runner_workflow_recovery.rs:135-161 と main.rs:321 に接続され、最初に走査し、その後各走査の終わりに5秒待つ独立した処理である。周期処理を待たなくても通常claimは要求時に復旧を試みる。並行処理やlock競合、途中の失敗によってそのpollで再開が成功する保証はない。
- 報告（未検証）: Rustの最初のpollがEMPTYになるのは、STOP laneと通常laneの双方で配信可能な候補が得られない場合である。例えばPASSが未続行でも、その時点でMapまたはPLANNED ImpactがなくcontextがNoneで、他の配信可能commandもなければEMPTYとなる。contextが揃って要求時復旧とcommitが成功し、発行commandが候補・Lease検証を通れば同じ最初のpollでCLAIMEDになり得る。候補はPENDINGまたは30秒以上前にSENT、同runner/session/generation、単一repositoryなどに限定され、最大32件をSKIP LOCKEDで検索し、observe_forに失敗した候補は飛ばす（runner_task_command_claim.rs:89-114, 218-260）。認証やDB等のエラーはEMPTYではなくエラー応答となる。
- 報告（未検証）: 指定されたRust src内の既存単体試験として、runner_workflow_recovery.rs:170-182は保存sequenceの正規形式、runner_workflow_impact_context.rs:160-179は重複nodeとImpact digestの結合を検証する。これらだけでは旧381行の同一pollでの配信を証明しない。

## Follow-up

- Rustの統合試験が指定読取範囲外にあるため、該当試験のパスと読取許可を提示してほしい。正式要件・受入条件との照合が必要なら、対象文書の具体的なパスも指定してほしい。
