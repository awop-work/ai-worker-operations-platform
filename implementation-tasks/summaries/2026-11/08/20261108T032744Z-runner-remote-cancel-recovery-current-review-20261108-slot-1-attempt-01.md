# runner-remote-cancel-recovery-current-review-20261108 実行Summary

- Task: runner-remote-cancel-recovery-current-review-20261108
- Worker: slot-1
- Attempt: 2fed2635-b3bb-41c3-ace3-789f7b158407
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-08T03:27:44.917Z

## 実行結果

旧Sessionによる新規操作を各非同期境界で止める必要がある。一方、確定したstale拒否後に保存済みUNKNOWNと新attemptの再観測結果をどう結び付けるかは、提示された契約だけでは決定できない。候補はJournal上の別Resultを通知済みにしてしまうため、そのまま採用できない。再接続時の2件の赤いassertionは旧Sessionの進行を単独では証明せず、提示されたprobeと候補内テストのカウンターにも差があるため、現行recheckで実行された正確なテストソースの確認が残る。

## 変更Path

- なし

## 検証

- 指定ソース、候補patch、baseline・candidate結果のSHA-256照合と読み取り専用調査: 指定された全7ハッシュは一致。テスト、アプリケーション、DB、ネットワーク、Git操作は実行していない。baseline結果は5成功・18失敗の計23件、candidate結果は21成功・3失敗の計24件を報告している。

## Findings

- 報告（未検証）: 観測・Session境界: runner/src/runtime/remote-cancel-production-host.ts:1953はTask側transportのcurrentSessionをRemote Cancelに渡す。runner/src/runtime/remote-cancel-loop.ts:185はループ先頭でSession IDとgenerationを確認するが、pendingCommands、claim、Finalizer、確認送信のawait後には再確認しない。切断、再接続、generation変更、stopがその途中で起きると、旧Sessionに紐づく後続操作が開始され得る。Transportのdisconnectはactive Sessionを無効化する（runner/src/transport/transport-session.ts:224、:551、:812）。
- 報告（未検証）: 観測・開始済みと未開始: runner/src/cancel/remote-cancel-finalizer.ts:365のprocessRunner.runにはSession判定がなく、観測後のclose、push、revertやRevert確認の複数processが続く。未開始のprocessは開始直前にfenceできる。既に開始済みのprocessの外部効果は取消しを仮定できず、完了または不明として保持し、次の認可済みattemptで実状態を確認する必要がある。候補も開始済みprocessを停止する保証はない。
- 報告（未検証）: 観測・Journalと権威: runner/src/journal/operation-journal.ts:351はoperation ID、payload digest、taskとreplay contextを照合し、ResultがなければDUPLICATE、あればREPLAYを返す。:474は終端Resultの上書きを拒否する。Finalizerの永続intentには元commandとresultIdがあり、runner/src/cancel/remote-cancel-finalizer.ts:197のJournal Session値は実Transport Session IDではなくRunner由来の固定値である。したがってJournalは受信・Resultと通知状態の永続記録であり、現在のSession認可の代用にはならない。Remoteの実状態は外部効果の判断根拠、Control PlaneのclaimとattemptはResult受理の権威である。
- 報告（未検証）: 観測・HTTPと再claim: control-plane/src/app/api/runner/v1/remote-cancel/results/route.ts:45は明示的なSTALE codeを含む409を返し、その他のrepository errorは503を返す。repositoryの:621はoperation、payload、dispatch attempt、期限、Runner、Session等を照合する。:435は既存Resultのidentityとdigestが一致する再送だけを冪等に扱い、:456は受理されたUNKNOWNをRECONCILIATION_REQUIREDにする。:496以降のclaimはPENDINGまたは期限切れSENTを対象とする。runner/src/cancel/remote-cancel-http.ts:204、:582は現在4xxを一般拒否として例外化し、loopはpending Resultの拒否でclaim前に抜けるため、再接続後も同じpendingに阻まれ得る。
- 報告（未検証）: 観測・候補: spec/.runner-remote-cancel-session-candidate-20261107.patchはSessionとstopをawait境界とprocess開始前に確認し、STALEを通知済みにせずclaimへ進める。候補は全409をSTALEとみなすが、実Routeが示すのは特定error codeを含む409である。応答本文を含む確定した拒否と、timeout、503、認証失敗、その他の拒否を区別する必要がある。受理済みACKを受けた後はSessionが変わっても、その実際に受理されたResultの通知済み記録を完了する既存動作を維持する。
- 報告（未検証）: 観測・UNKNOWN不整合: spec/.runner-remote-cancel-revert-unknown-probe-20261107.ts:39–118では、模擬revert mutation後の照会失敗でUNKNOWNを保存し、その直後にSessionを切り替える。旧attemptは模擬STALE、新attemptでは模擬MERGEDを観測しSUCCEEDEDを送る。runner/src/cancel/remote-cancel-finalizer.ts:546は元のresultIdを使いながらREPLAYでも再観測Resultを返し、:549で保存を省略する。:573はoperation単位で通知済みにするため、実際に送ったSUCCEEDEDとJournalのUNKNOWNが食い違い、:583のpost-Revert成功gateは満たされない。以前の設計報告の結論は現行コードでも成立し、このREPLAY上の不整合自体は候補以前から存在する。probeのSUCCEEDED保存assertionを満たすためUNKNOWNを上書きすることはJournal不変契約に反する。
- 報告（未検証）: 観測・再接続テスト: spec/.runner-remote-cancel-loop-red-20261107.ts:36–66は同一commandを毎回返し、execute回数だけを数える。reconnectではcurrentを新Sessionに変えるため、旧ループを正しく抜けた後、外側のループが新Sessionで同じfake pendingまたはfake claimを受け直してexecuteし得る。カウンターにはSessionまたはclaim回数の帰属がなく、赤いassertionだけでは旧Sessionが進んだと証明できない。対照的に候補patch:754–812の別テストはpendingReadsが2回目でabortする。提示されたcandidate結果JSONには失敗名だけがあり、現行24件recheckの実行テストソースや呼出し履歴を特定できないため、2件が実際にfresh Sessionによる実行だったと断定することもできない。
- 報告（未検証）: 提案・最小の接続された安全境界: 捕捉したrunner ID、Session ID、generationとstopを、pending取得後、各pending処理前、confirmation取得・送信前、onSession後、claim応答後、Finalizerの非同期処理後、および各process開始直前に確認する。受信済みcommandやJournal intentは削除しない。確定したSTALEは通知済みにせず、そのoperationを同じpending走査で繰り返さず新claimの機会を残す。通信結果が不明なら受理を推測せず既存retry境界に留める。Journalに保存されたResultと送信Resultが同一であることを確認できない場合は送信・通知済み更新を保留し、該当operationのmutationを再実行しない。
- 報告（未検証）: 未解決・復旧: spec/implementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.mdは旧Sessionを拒否し、AWOP-05-06-C2-idempotent-receive-replay.mdは保存済みResultの再送と副作用の重複防止を要求する。AWOP-07-12-R6-production-remote-cancel-transport.mdは旧attempt拒否とRemote再照合を要求し、Journal再設計を対象外とする。旧attemptの保存Resultをそのまま送ればstaleとなり、新attemptに包み直せばidentityやpayloadが変わる。新しい観測Resultを送れば、現行Journalの通知記録と対応しない。どの主体がどのidentity・証拠で新観測を保存・受理し、UNKNOWN後の照合を進めるかの正式判断が必要である。また、intent保存後でprocess未開始の場合も現行DUPLICATEはmutationを許さないため、開始有無を永続記録から安全に区別できない限り実行を推測しない。完全自動復旧は提案しない。
- 報告（未検証）: 検証提案: 既存のrunner/tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:85、:185、runner/tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:204、:348とHTTP test :663、:871を基盤にする。追加の最小回帰は、各awaitとprocess直前の切断・再接続・generation変更・stop、開始済みmutationの不明結果と重複防止、旧Sessionと新Sessionそれぞれのexecute・claim記録、STALE本文とその他409・503・timeoutの区別、ACK受信直後のstop、UNKNOWN保存後の新attemptとJournal通知identity、未開始intentの安全停止である。模擬HTTP・processによる試験と、実Routeを通すDB受理・競合試験および実runtimeのSession切替確認は別の検証であり、提示結果は実GitHubや実DBの効果を示さない。

## Follow-up

- Coordinatorに、確定STALE後の新attemptで保存済みResultと再観測結果のidentity・通知記録をどう扱い、UNKNOWNの照合を誰が進めるか、正式契約上の判断を依頼する。
- 現行24件recheckで実行された正確なprobeソースと、再接続2件のSession別・claim別呼出し記録を提示する。結果JSONと提示された2種類のテストだけでは失敗の実行主体を確定できない。
