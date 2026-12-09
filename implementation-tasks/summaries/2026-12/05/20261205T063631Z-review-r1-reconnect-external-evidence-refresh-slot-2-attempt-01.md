# review-r1-reconnect-external-evidence-refresh 実行Summary

- Task: review-r1-reconnect-external-evidence-refresh
- Worker: slot-2
- Attempt: f8fe34bc-3aeb-4cbe-b2b3-bf97788d47d8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T06:36:31.473Z

## 実行結果

保存済みの不確実な外部操作結果について、現行Rustの通常再接続経路には、後から得た確定証拠を同じJournal結果へ反映して待機を解除する経路を確認できなかった。旧84ab9b8も照合ポートを持つが、既定のinstalled構成には接続されていない。旧scheduled reconnectの呼び出し元は指定範囲内では確認できず、端から端までの到達性は未確定。

## 変更Path

- なし

## 検証

- 指定されたローカルソースと git show/git grep 84ab9b8 の読み取り: 完了。テスト、外部接続、ファイル変更、状態変更は実行していない。

## Findings

- 報告（未検証）: 要件: requirements/05-local-runner.md:108-125 は未確認のGit外部操作をCheckpointに含め、安全性の確認後に履歴を照合して再開することを求める。requirements/06-task-assignment.md:90-100 はWAITING Taskの再開可能化とAssigneeによる明示的な再開を区別する。証拠の更新やholdの解除を、Taskの自動再開と同一視できない。
- 報告（未検証）: 旧経路の観察: runner@84ab9b8:src/runtime/main.ts:719-729 は接続後にreconcileを実行し、IDLEまたはRESUMED以外ではhostを開始しない。同:747-756 は稼働中のreconnect/reconcile handlerを公開し、src/runtime/remote-cancel-production-host.ts:1646-1662 は実行前にavailabilityを閉じ、成功結果でのみ安全ゲートを開く。ただし指定範囲ではそのhandlerを定期的に呼ぶ呼び出し元を確認できず、WAITING後の通常の起床は未証明。
- 報告（未検証）: 旧証拠経路: runner@84ab9b8:src/recovery/reconnect-reconcile.ts:344-372 はCheckpointとJournalの候補を統合し、旧形式の候補をremoteOperations.observeへ、JournalにあるGit操作をgitOperationReconcile.reconcileへ渡す。同:623-661では非空候補に対応するportがなければ待機し、同:664-698では結果の操作ID、Task、Runner、outcomeを検証する。reconciler自体によるJournal書き込みはこの経路に示されず、注入port内の永続更新の有無はその実装次第。
- 報告（未検証）: 旧installed構成: runner@84ab9b8:src/runtime/remote-cancel-production-host.ts:1333-1338 の既定reconnectReconcileにはcheckpointStore、executionResume、freshState、worktreeがあり、remoteOperationsとgitOperationReconcileは渡されない。任意portを受け入れる汎用構成を既定のproduction wiringと見なせない。同:1218-1221 の既定executionResumeはundefinedを返し、reconnect-reconcile.ts:375-382,700-727 は認可不足なら待機する。したがって、仮に注入portが観測に成功しても既定構成でholdが解除されるとは言えない。
- 報告（未検証）: 現行Rustの保存済みUNKNOWN: crates/awop-runner/src/state/journal.rs:29,368-384,530-559 はUNKNOWNを終端扱いし、updateとrecord_resultは終端結果の再更新を拒否する。crates/awop-runner/src/transport/finalizer.rs:178-198,279-323 は保存済み結果を読み、結果が既存ならsaveを拒否する。初回の結果記録は可能だが、同じ保存済みUNKNOWNを後の確定結果に更新する経路ではない。
- 報告（未検証）: 通知経路も証拠更新にはならない: crates/awop-runner/src/runtime/installed_finalizer.rs:83-111 はUNKNOWNを再送候補から除外し、effect ownerによる新しい観測が必要とする。同:176-205,221-247 の成功済み結果の通知とmark_notification_sentは配信状態を更新するもので、UNKNOWNの確定証拠を書き直さない。対象範囲で確認したJournalの結果書き込み呼び出しも終端UNKNOWNを変更できない。
- 報告（未検証）: 現行Rustの待機: crates/awop-runner/src/runtime.rs:302-340 はCheckpointがある通常復旧でavailabilityを閉じ、Cancel cleanup以外はfalseを返す。crates/awop-runner/src/recovery/local.rs:324-335 は現在のunconfirmedExternalが非空なら拒否し、空になっても保存済みCheckpointとのsnapshot一致を要求する。同:47-65 の比較は原則完全一致であり、仮にJournalだけを確定状態へ更新しても、Checkpoint側に同じUNKNOWNが残るケースではJournalMismatchとなる。Checkpointなしでもrecovery/reconnect.rs:16-28 と runtime/execution.rs:125-142 はUNKNOWNまたは未通知の外部操作をidleとせず、次の受領判定で再評価するだけで観測・更新しない。
- 報告（未検証）: 提案: Worker向けの最小fixtureは、同一operationId・旧Execution/session・Checkpoint・JournalにGIT_EXTERNALのUNKNOWN結果を一件保存し、効果所有者の観測が最初は不明、後に同じ操作の確定証拠を返す局所fixtureとする。実際のinstalled receipt/recovery経路を通し、初回はhold、後続の通常起床で新たな外部effectを発行せず、検証された証拠が耐久化され、Checkpointとの整合と通知条件が満たされた後にholdを解除することを確認する。誤ったidentity、古いsession/generation、依然不明な証拠ではholdを維持し、Task自体の再開には別途必要な明示操作と認可を維持する。実装方式や既存UNKNOWN結果を直接変更できるかは、effect ownerと永続契約の確認後に決める。
- 報告（未検証）: 未確定: 旧scheduled reconnectを実行する外側のtransport/service呼び出し元、任意に注入された旧Git照合portの具体的な永続化、現行Rustの指定範囲外にあるeffect ownerの別途maintenance経路、実行時の実際の起床タイミングは検証していない。対象外の経路が存在しないとは断定しない。

## Follow-up

- 旧scheduled reconnectの呼び出し元とGit操作のeffect ownerについて、該当する旧transport・execution・journal実装の読み取り範囲を指定する。
- 現行Rustのeffect ownerとJournal永続契約を確認した上で、提案した同一UNKNOWN結果の再観測・耐久化・通常起床のfixtureをWorkerに割り当てる。
