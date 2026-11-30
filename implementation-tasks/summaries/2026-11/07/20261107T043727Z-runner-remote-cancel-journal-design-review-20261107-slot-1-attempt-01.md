# runner-remote-cancel-journal-design-review-20261107 実行Summary

- Task: runner-remote-cancel-journal-design-review-20261107
- Worker: slot-1
- Attempt: 0e504fee-ddab-4adc-8050-90df450af08e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T04:37:27.132Z

## 実行結果

候補は適用できない。UNKNOWNのRevert Resultを保存後、旧attemptが拒否され、新claimで統合済みと再観測すると、Control PlaneにはSUCCEEDEDを送れる一方、JournalにはUNKNOWNが通知済みとして残り、post-Revert確認が進まない。この不整合は候補以前からあるREPLAY処理の問題でもある。既存の不変Resultとidentity契約を保ちながら完全に復旧する方法は、提示された要件だけでは確定できない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース、候補差分、Ticket、提示probeとEvidenceの照合: 実施。テストやアプリケーションコードは実行していない。probeの失敗と候補の既報テスト結果は報告内容を参照したものであり、再実行していない。HTTP、Credential、Git／ghの外部効果は提示Evidence上で模擬されている。

## Findings

- 報告（未検証）: 観測・既存欠陥: Runnerのsrc/runtime/remote-cancel-loop.ts:185はSessionをループ先頭で確認するが、claim、Finalizer、送信のawait中にSessionが変わった後の各段階では確認しない。旧Sessionで新たな操作やResult送信に進み得る。旧pending Resultが拒否されると例外でclaim前にループを離れるため、再接続後も同じpending処理に阻まれ、新claimを取得できない場合がある。
- 報告（未検証）: 観測・候補の効果と限界: specの.runner-remote-cancel-session-candidate-20261107.patchは各await境界とprocess呼び出し前後にcurrent判定を追加し、Result送信の409をSTALEとして通知済みにせずclaimへ進める。開始済みprocessを停止する保証はない。Control Planeのsrc/app/api/runner/v1/remote-cancel/results/route.ts:45では現在409はSTALEに対応するが、候補はresponse bodyを検証せず全409をSTALEと分類する。通信失敗や503は受理・拒否が未確定であり、確定したstale拒否と同じ扱いにできない。
- 報告（未検証）: 観測・境界: Control Planeのsrc/control-server/persistence/remote-cancel-handoff-repository.ts:603はoperation、payload、attempt、claim期限、RunnerとSession等を照合する。新claimは同一operation／payloadに新dispatchAttemptIdを与え、期限前の旧Resultを常に受理するわけではない。保存済みResultは同ファイル:435でidentityとpayload digestが一致する場合だけ冪等に受理され、別Resultは競合する。claim対象は同ファイル:510のPENDINGまたは期限切れSENTであり、受理済みUNKNOWNはRECONCILIATION_REQUIREDへ遷移する。
- 報告（未検証）: 観測・Journalと既存欠陥: src/journal/operation-journal.ts:350は同一operation IDのpayload digestとtask、replay contextを検査し、未登録をNEW、Result未保存をDUPLICATE、保存済みをREPLAYとする。recordResultは同ファイル:474で終端Resultの書換えを拒否する。しかしsrc/cancel/remote-cancel-finalizer.ts:539はREPLAYでも保存Resultを返さず、mutationを禁止してRemoteを再観測し、その新Resultを返す。Journal contextのSessionは実Transport SessionではなくRunner由来の固定値（同ファイル:197）である。したがって同じJournal上のResultと実際に送るResultが異なり得る問題は候補以前から存在する。
- 報告（未検証）: 観測・候補で顕在化する回復不整合: 提示probeではRevert作成後の照会失敗でUNKNOWNを保存し、保存直後にSessionが切り替わる。旧ResultがSTALEとされた後、新attemptではMERGEDを確認しSUCCEEDEDを送るが、REPLAY分岐はJournalを書き換えず、markResultSentはoperation単位でUNKNOWNをNOTIFIEDにする。src/cancel/remote-cancel-finalizer.ts:583はJournalのSUCCEEDEDかつREVERT_INTEGRATEDかつNOTIFIEDを要求するため、post-Revert確認は保留される。Evidenceが報告する失敗は、このコード経路と一致する。probeは模擬環境のため、実サービスでの発生頻度や実運用上の到達を実測したものではない。
- 報告（未検証）: 観測・テストの限界: 候補差分中の成功replay試験は最初に保存されたResultが既にSUCCEEDEDであり、新attemptの再観測後もJournalの成功状態が変わらない。UNKNOWNから実状態がMERGEDに変わる場合の、送信Resultと保存Resultの相違やpost-Revert gateを検証しない。既存のtests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:348の通知消失試験もCloseの成功経路である。
- 報告（未検証）: 提案・安全に確定できる最小範囲: 旧Sessionの新規操作をfenceし、確定したstale拒否では通知済みにせず、新claim取得を妨げないようにする。新claim後は同一operationのGit mutationを再実行せず実状態を照合する。送信成功だけを根拠に、異なるJournal Resultを通知済みとして扱ったりpost-Revert成功と判定したりしない。成功応答を既に受けた場合の通知済み記録は維持する。これらは安全条件であり、完全な復旧設計の確定を意味しない。
- 報告（未検証）: 未解決: AWOP-05-06-C2は完了済みoperationの保存Result再送と旧Session除外を要求し、AWOP-07-12-R6は新attemptでのRemote再照合と旧attempt拒否を要求する。既存JournalのUNKNOWNをSUCCEEDEDに上書きすることは不変契約に反する。保存済みUNKNOWNを新attemptに合わせて包み直してもResultのidentity・payloadが変わり、受理されればControl PlaneはRECONCILIATION_REQUIREDとなる。一方、再観測したSUCCEEDEDを同一operationの別Resultとして送るとJournal replayとの対応が失われる。別operationや別証拠、通知記録の拡張、Control Plane側の照合手順のいずれを許すかは提示Ticketでは定まらず、Journal再設計を対象外とするR6の範囲内で完全回復できるとは断定できない。

## Follow-up

- Coordinatorに、確定したstale拒否後の新attemptについて、保存済みResultのidentityと再観測結果をどう関連付け、UNKNOWN受理後または再観測成功後にどの主体が回復を進めるか、正式要件・Ticketの判断を求める。
