# review-c5-exact-workflow-replay-consumer 実行Summary

- Task: review-c5-exact-workflow-replay-consumer
- Worker: slot-1
- Attempt: 63edd66e-200c-470c-a65f-e8fa9a4895a2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T16:57:01.152Z

## 実行結果

保存済み Workflow 結果の再送では、Runner は HTTP 204 を通知成功として Journal を更新し、409 を配送失敗として未通知の結果を保持する。旧版と Rust の応答差は運用上の配送完了状態に影響する。旧版の exact replay と新規結果の認可経路は別であり、Rust の replay fence を変更する際もこの区別が必要。

## 変更Path

- なし

## 検証

- 指定された source、既存 summary、requirements の読み取り: 実施。DB の起動、比較ケースの再実行、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: Runner の現在の Task caller は awop-runner/crates/awop-runner/src/runtime/commands.rs:753 の Dispatch::execute で、実行後に ResultSender::send_task を呼ぶ。runtime/result.rs:190 では保存済みの exact result と現在の認可を確認して送信する。204 は成功として再度 exact result と認可を確認した後、state/journal.rs:595 の mark_notification_sent で NOTIFIED にする。409 は非 2xx として Err(()) となり、DispatchFailure::ResultDelivery に変換され、通知状態は更新されない。結果そのものは保持される。
- 報告（未検証）: 判断: 既存 summary の大きい過去 attempt の比較では、保存済み結果の再送は旧版が受理し Rust が 409 を返し、サーバー側保存値は不変だった。しかし Runner 側では 204 により配送完了、409 により未通知・配送失敗となるため、単なる HTTP 表示差ではない。再配送の機会があれば保存済み結果の送信を再試行できるが、この調査だけでは定期的な自動再試行を保証できない。根拠: ai-worker-operations-platform/implementation-tasks/summaries/2026-12/03/20261203T095345Z-command-result-prior-claim.md、awop-runner/crates/awop-runner/src/runtime/result.rs:221。
- 報告（未検証）: 観察: 旧版の completed replay は task-transport.ts:2045 で outbox を読み、INVALIDATED を拒否し、Task 全体で attemptNumber 降順・startedAt 降順・executionId 昇順の最新 Execution に一致させる。その後 task-workflow-production.ts:199 で保存済み OperationResult、result Evidence、continuation Evidence、結果 ID・sequence・command・operation・execution・session・generation・digest と Workflow 内容を照合する。成功時は task-transport.ts:2825 で stage を再実行せず受理する。
- 報告（未検証）: 観察: 旧版の scoped ingress は対象 Execution の Claim を読み、通常の Workflow replay に ACTIVE かつ未解放の Claim と、同じ Runner・Session・Generation の HELD で未期限切れの Lease を要求する。実行主体、Repository binding、Membership、TASK_EXECUTE 権限も確認する。根拠: awop-control-plane/src/control-server/runner-transport/task-transport.ts:2218、:2259、:2325。通常の結果認可は別途、最新の有効 Claim を選び、その Claim 内の全状態を含む最大 attempt の Execution を選ぶため、同一 Claim 内の後続 attempt は古い結果を遮断する。根拠: awop-control-plane/src/control-server/persistence/command-outbox/command-result-authorization.ts:430、:493。
- 報告（未検証）: 観察: 旧版の exact replay 判定は outbox status について INVALIDATED のみを明示的に拒否する。readTaskWorkflowCommand は safeParameters に Workflow があればそれを読み、readCommandForResult にも SENT／ACKNOWLEDGED の条件はない。一方、通常の WAITING 内の新規結果候補には SENT または ACKNOWLEDGED を要求する。根拠: awop-control-plane/src/control-server/runner-transport/task-transport.ts:2050、:2233、:2396、awop-control-plane/src/control-server/workflow/task-workflow-production-persistence.ts:132。未配送状態の exact replay 受理は、他の保存証拠と認可条件が揃う場合のコード上の帰結であり、今回の実行測定ではない。
- 報告（未検証）: 観察: Rust の REPLAY_SCOPE は永続 Result と二つの Evidence に加え、outbox が SENT／ACKNOWLEDGED、現在の ACTIVE Claim、HELD 未期限切れ Lease、Task 全体の最新 Execution を要求する。scope 不一致時は別の新規結果 fence にフォールバックし、そちらも issued status、現行 Execution、Claim、Lease を要求する。根拠: awop-control-plane/crates/awop-control-plane/src/runner_task_workflow_replay.rs:24、:189、awop-control-plane/crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:45。
- 報告（未検証）: 提案: Rust の回帰テストでは、完全な保存済み Result と両 Evidence を備えた同一 payload を基準に、未配送 outbox、別の解放済み Claim に属するより大きな attempt、同一の現行 Claim に属するより大きな attempt をそれぞれ独立に配置し、旧版との応答と永続値の不変性を確認する。併せて新規結果では未配送 outbox と superseded Execution を拒否し、変更された結果・不足 Evidence・失効した Session／Lease・権限剥奪・旧 Generation を拒否する負例を置く。解放済み Claim 上の大きい attempt は現行 Claim 内の supersession と区別し、旧 summary の測定結果を一般化しない。

## Follow-up

- なし
