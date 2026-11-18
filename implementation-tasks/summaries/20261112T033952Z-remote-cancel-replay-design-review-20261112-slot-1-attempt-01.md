# remote-cancel-replay-design-review-20261112 実行Summary

- Task: remote-cancel-replay-design-review-20261112
- Worker: slot-1
- Attempt: dec968c2-fdb6-46dd-adad-ad9229f7e96d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-12T03:39:52.226Z

## 実行結果

現行契約では、Runnerだけで失われたACKと期限切れ後の新attemptを完全に回復できるとは証明できません。保存Resultの正確な再送と、旧attemptの拒否および新しいRemote観測の受理を両立するには、Control Planeとの回復境界を追加する必要があります。調査は作業ツリーの静的解析であり、実行中に読み込まれたProtocolの固定版と全対象のコミット済み挙動は確認できていません。

## 変更Path

- なし

## 検証

- 対象ソース、Ticket、要件、対象範囲のgit diffを読み取り専用で確認: Runner HEAD 7ca261cbe1279c317f675046edb637a188f043cc、Control Plane HEAD 033f0e0089d495ad2168a0c0b6e4bc529a412bf8、Protocol HEAD b552ec4bff78573ee9376e7b67ea06720378d3e0、spec HEAD 0b9e85b8b014617d19b37fe401f7c4ef797123b0。RunnerとControl Planeの対象ファイル、Protocolの対象DTOには未コミット差分があり、以下の行番号と挙動は現在の作業ツリーを指します。
- テスト・実Git操作・DB・外部サービス接続: 契約に従い実行していません。テストはソースを静的に確認しました。

## Findings

- 報告（未検証）: 観測: インストール構成は専用Journalを既定で使い、Task transportの現在Sessionを参照します（runner/src/runtime/remote-cancel-production-host.ts:1948、runner/src/runtime/remote-cancel-loop.ts:271）。ループはpendingをclaimより先に送信し、送信失敗で外側へ戻ります（runner/src/runtime/remote-cancel-loop.ts:135、:183）。HTTP adapterはResult送信時にSessionを検証するものの本文には含めず、非成功応答を例外化します（runner/src/cancel/remote-cancel-http.ts:582）。Sessionの確認はループ先頭にあり、claimやFinalizerのawait中の変更は各段階で確認されません。
- 報告（未検証）: 観測: Control PlaneはResult保存前にoperation、payload、attempt、期限、Runnerおよび保存済みclaimのSession等を検査します（control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:603）。期限切れでも既存Resultの冪等照合より先にstaleとなります。HTTP routeは認証後、明示的なSTALEだけを409、それ以外のrepository errorを503にします（control-plane/src/app/api/runner/v1/remote-cancel/results/route.ts:22）。したがってACK消失後のSTALEは、未コミットと、既にコミット済みだが期限切れまたはSession変更後の再送を区別しません。
- 報告（未検証）: 観測: コミット済みの場合、Control PlaneはResult identityとpayload digestなどが一致した場合のみ冪等に受理し、UNKNOWN／REJECTEDはRECONCILIATION_REQUIREDへ遷移します（control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:435）。未コミットで期限切れの場合、再claimは同じoperation／payloadに新dispatchAttemptIdを発行します（同:496、control-plane/src/control-server/runner-transport/remote-cancel-transport.ts:103、:173）。旧Resultのattemptを書き換えると完全一致の再送ではありません。
- 報告（未検証）: 観測: Journalは同一operationの保存ResultをREPLAYとして返し、終端Resultの書換えを拒否します（runner/src/journal/operation-journal.ts:351、:475）。ところがFinalizerはREPLAYでも保存値を返さずRemoteを再観測し、新しいResultを送れる一方、通知済みはoperation単位で記録します（runner/src/cancel/remote-cancel-finalizer.ts:534、:573）。保存UNKNOWN後にRemoteが統合済みとなると、送った成功と通知済みUNKNOWNが食い違い、post-Revert gateは保存済み成功を要求するため進みません（同:578、runner/src/runtime/remote-cancel-loop.ts:113）。同一成功状態でも再観測時刻が変わればpayload digestは変わり得ます。
- 報告（未検証）: 観測: crashでSTARTEDだけが残るとpendingCommandsはNOT_NOTIFIEDの終端Resultだけを列挙するため、その時点では自発的に回復しません（runner/src/cancel/remote-cancel-finalizer.ts:562）。後続claimでDUPLICATEになればmutationを許可せず再観測できますが、旧intentのcommandと新attemptのResultを混同しない永続化が必要です。OPENなRevertはResultなしで待機します（同:442）。
- 報告（未検証）: 観測: 注入Journalは専用ファイルとは限りません。pendingCommandsはGIT_EXTERNALを走査した後にREMOTE_CANCEL intentを解析して絞りますが、追加のattempt記録を導入するなら共有Journal内での名前空間衝突、他operationの通知状態の誤更新、再起動後の発見を検証する必要があります（runner/src/cancel/remote-cancel-finalizer.ts:562、runner/src/runtime/remote-cancel-loop.ts:271）。Journalのキューはインスタンス単位です（runner/src/journal/operation-journal.ts:279）。複数インスタンスが同じファイルを共有する場合の排他保証は、この調査では確認できていません。
- 報告（未検証）: 提案: 最小の追加境界として、認証済み現在Sessionから、対象handoffと旧Resultの完全なidentity／digestについて、Control Planeがコミット済みか未受理かを権限付きで確定できる回復照会を設けます。コミット済みなら正確な保存Resultに対応する通知だけを確定し、未受理なら新claimのもとで既存operationのmutationを繰り返さず再観測します。新観測は旧Resultを書き換えず、attemptに結び付く別の永続Result／Evidenceとして記録し、Control Planeが明示的に照合して受理する境界が必要です。既にUNKNOWNが受理済みの場合も、その後の照合Evidenceを進行に反映する手順が別途必要です。これは方向性であり、既存のR6範囲内のRunner-only設計とは断定できません。
- 報告（未検証）: 根拠と未解決: AWOP-05-06-C2の:22、:27、:29は保存Resultの再送と旧Session除外を要求し、AWOP-07-12-R6の:78、:85-88はJournal再設計を対象外としつつ旧attempt拒否とRemote再照合を要求します。具体的な照会DTO、未受理の証明、UNKNOWN受理後の正式な再照合遷移、attempt別永続化と通知の所有者は要件・Ticketで確定する必要があります。すべての409をstale扱いすることや、異なるResultの送信を根拠に元Resultを通知済みにすることは採用できません。
- 報告（未検証）: 検証提案: 模擬transportと永続Journalで、サーバー未コミット／コミット済みのACK消失、期限切れ、Session切替、再claim、UNKNOWNから成功への観測変化、正確なdigest一致と不一致、STARTED直後・Result保存直後・ACK直後の再起動、共有注入Journal、Close→DeleteとRevert→post-Revert確認を検証します。各ケースでmutation回数、保存Resultと通知identity、Control Planeの状態を確認します。既存の模擬期限切れ試験はOPEN Revertから新claimを経る経路であり、保存UNKNOWNと異なる成功の通知整合性を証明しません（runner/tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:231）。

## Follow-up

- Coordinatorで、旧Resultの受理状態照会と新attemptの再観測Evidenceを扱うControl Plane／Protocol／永続化の追加境界、および受理済みUNKNOWNからの正式な回復遷移を確定してください。
- 許可された読取範囲で実際にインストールされたProtocol固定版と、関連するコミット済みスナップショットとの差分を確認し、上記設計を対象RouteとRunnerの模擬統合テストで検証してください。
