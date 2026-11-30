# remote-cancel-recovery-state-review-20261112 実行Summary

- Task: remote-cancel-recovery-state-review-20261112
- Worker: slot-1
- Attempt: 7f7919df-9c76-4a5d-a147-d7fa692125fe
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-12T04:09:05.283Z

## 実行結果

現行コードでは、同一handoffの新claimは通常のResult受理経路に対して旧attemptの未受理を示す強い証拠になる。ただし、失われたACK、claim応答の消失、受理済みUNKNOWNの回復をすべて処理する契約は未完成である。保存Resultの完全一致照会と、attemptごとの耐障害記録を追加する案を示す。正式な再照合遷移と保存契約は未確定のため、実装可能な完全解としては確定できない。

## 変更Path

- なし

## 検証

- 指定されたRunner・Control Plane・要件・Ticket・前回Summaryの静的調査: 実施。テスト、DB、外部サービス、実Git操作は実行していない。

## Findings

- 報告（未検証）: 観測 — claimとResultの競合: Control PlaneのclaimNextはPENDINGまたは期限切れSENTだけを選び、handoff行をFOR UPDATE SKIP LOCKEDする。Result受理も同じhandoffをロックし、Result保存とstatus変更を同一transactionで行う。旧Resultが先にcommitすればstatusはRESULT_RECEIVED、FAILEDまたはRECONCILIATION_REQUIREDとなり通常claim対象外。新claimが先にcommitすればdispatchAttemptIdが更新され、後続の旧Resultはstaleとなる。in-flight旧requestが行ロックを保持中ならclaimはその行をskipし、成功したclaimが同じhandoffを指す場合とは区別する。根拠: control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:435、:455、:496、:541、:603、:629、:741。
- 報告（未検証）: 観測 — 証明の限界: この結論は同一project・handoff・operationとpayloadの正常なclaim応答、原子的commit、他経路が受理済みResultをPENDING/SENTに戻さないという現行状態遷移に依存する。claimNextのSQLはresult_id IS NULLを明示しておらず、claim応答自体も未受理の明示的証明ではない。claimがEMPTY、別operation、応答消失、transaction失敗の場合は証明にならない。一般のrecordResultも存在するため、全書込経路・DB制約まで調査範囲から保証できない。期限境界はclaimが<=、Result拒否が<であり、同時刻でも行ロックとattempt照合が必要。根拠: 同repository.ts:405、:511、:515、:633。
- 報告（未検証）: 観測 — 現行Runnerの欠陥: JournalはoperationId単位でResultを固定し、同一operationの受信にREPLAYを返すが、Finalizerは保存Resultを返さず再観測値を返し、その後operation単位でNOTIFIEDにする。観測時刻を含む新Resultが受理されても古い保存Resultを通知済みにするため、前回のRunner-only候補は採用できない。pendingの送信失敗はclaimより先にループを中断し、staleなpendingを無限に再送し得る。根拠: runner/src/journal/operation-journal.ts:351、:474、:519、runner/src/cancel/remote-cancel-finalizer.ts:534、:547、:562、:573、runner/src/runtime/remote-cancel-loop.ts:135、:190。
- 報告（未検証）: 提案 — 状態表1: 保存済み旧Result R0、NOT_NOTIFIED、旧claimが有効か不明 → R0の完全な保存値を再送。204ならR0自身のJournal recordだけをNOTIFIEDにする。応答消失なら書換えなしで再試行。Resultを再生成しない。crashが送信前・送信後・通知書込前のいずれでも同じR0を再送する。現在のServerは期限や旧session検査を冪等照合より先に行うため、204以外を受理済みと解釈しない。
- 報告（未検証）: 提案 — 状態表2: R0の明示的STALE → R0のResultとNOT_NOTIFIEDを変更せず、現在認証された回復照会へ進む。照会がR0完全一致のACCEPTEDならR0のJournal recordをNOTIFIEDにする。照会失敗・認可失効・digest不一致・曖昧な503ならR0をそのまま保留。読み取りだけの照会はServerのhandoffやEvidenceを更新せず、古いResultを再受理しない。現行HTTP adapterはエラー種別を十分に保持しないため変更が必要。根拠: control-plane/src/app/api/runner/v1/remote-cancel/results/route.ts:22、runner/src/cancel/remote-cancel-http.ts:582。
- 報告（未検証）: 提案 — 状態表3: 照会が未一致・未受理、または再claim可能な状態 → 単なる未受理照会時点だけではin-flight旧requestを排除できないため、同一handoffの新claimがcommitしたことを確認するまで新attemptを進めない。新claim後、旧R0はNOTIFIEDにせずSUPERSEDEDと区別する耐久markerを、旧Resultを参照する回復記録に保存する。旧operationのResultは不変。claim応答消失やmarker保存前のcrashでは、旧Resultの照会からやり直し、期限後に再claimする。markerは同一operation・旧attempt・新attempt・payloadの対応を検証し、別operationや別digestなら停止する。
- 報告（未検証）: 提案 — 状態表4: 新claim下の再観測 → mutation許可を与えずRemoteを観測し、結果R1を新attemptに対応する別の耐久recordに保存してから送る。成功・UNKNOWN・REJECTEDを問わずR1のResultと通知状態はR0から独立させる。R1が受理されたらR1 recordだけをNOTIFIEDにする。観測が変化してもR0は変更しない。観測が未確定ならR1を確定せず保留し、無条件mutationを繰り返さない。既存JournalはoperationId一件で終端Resultを再保存できないため、衝突しない名前空間を持つattempt記録または同等の新しい耐久保存が必要であり、Journalの共有・原子性も設計対象になる。根拠: runner/src/cancel/remote-cancel-finalizer.ts:440、:475、runner/src/journal/operation-journal.ts:133、:474。
- 報告（未検証）: 提案 — 状態表5: 旧operationがSTARTEDでResult未保存、またはRevertがOPENでResultを返していない → 旧intentを残し、新claim後にmutationなしで再観測する。新attempt用に観測Resultを保存し送る。OPENなど待機状態は記録・再起動後に発見できる必要があり、現在のpendingCommandsはNOT_NOTIFIEDだけを対象にするためSTARTEDだけでは自発回復しない。crash後も旧intentを新規操作とみなさない。根拠: runner/src/cancel/remote-cancel-finalizer.ts:459、:534、:562。
- 報告（未検証）: 提案 — 状態表6: R1がREVERT_INTEGRATED成功として受理・対応recordがNOTIFIED → その正確な成功Resultを根拠にpost-Revert confirmation outboxを送る。confirmation送信後の応答消失は既存outboxの再送契約で回復し、拒否ならquarantineする。R0のUNKNOWNがNOTIFIEDまたはSUPERSEDEDであることだけでは送らない。現行isResultSentは元operation recordだけを見るため、成功したattempt recordとconfirmationを明示的に結び直す必要がある。根拠: runner/src/runtime/remote-cancel-loop.ts:113、runner/src/cancel/remote-cancel-finalizer.ts:578、control-plane/src/control-server/runner-transport/remote-cancel-transport.ts:232。
- 報告（未検証）: 提案 — 読取専用ACK照会の照合: 要求には現在session・restoreGenerationと保存R0そのもの、またはその正規化digestおよびidentityを渡す。ServerはprojectId、handoffId、operationId、taskId、snapshotId、targetBindingId、action、resultSequence、command payloadDigest、assignedRunnerId、repositoryId、repositoryRunnerBindingId、旧dispatchAttemptId、resultId、statusを保存されたhandoffと照合し、特にSHA-256(serializeRemoteCancelResult(R0))を保存resultPayloadDigestと比較する。commandのpayloadDigestとResult digestを混同しない。既存保存値に旧attemptを独立して保持できない場合は完全な照合可能性を確認するか、必要な受理identityを追加保存する。根拠: control-plane/src/control-server/runner-transport/remote-cancel-transport.ts:103、control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:621、:656、:721、control-plane/src/control-server/persistence/remote-cancel-handoff-runtime.ts:280。
- 報告（未検証）: 提案 — 照会の認可: 同一transactionの一貫した読取で現在の有効Credential、RunnerとOwner、CONNECTEDな現在Session、そのSessionのrestoreGenerationが現在世代と一致すること、active Membership、許可済RepositoryRunnerBinding、対象Taskのassignee、ExecutionとRunnerの対応、対象bindingを検証する。受理済み結果の照会ではTaskが既にterminalでもよいかを正式に定義し、実行権限や旧Sessionを再有効化しない。認可変更と競合しないロックを用い、照会は照合結果のみ返す。現行authorityはこれらの大半をFOR SHAREで確認し、既存Result時にはCANCELING要件を緩める。根拠: control-plane/src/control-server/persistence/remote-cancel-handoff-runtime.ts:202、:243、:260、control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:639、requirements/05-local-runner.md:137。
- 報告（未検証）: 未解決 — 受理済みUNKNOWN/REJECTEDはRECONCILIATION_REQUIREDであり、新claim対象ではなく、同一handoffに別Resultを保存すると競合する。現在の要件と調査範囲から、新Evidenceでその状態を進める権限、遷移、Result所有者は確定できない。また照会の漏えい防止、旧attemptの完全な永続identity、保存済みResultと新世代の照会の扱い、共有Journalの複数インスタンス排他は未証明。R6は既存Journal再設計を対象外とするため、追加契約とScopeの決定が必要。根拠: 対象R6 Ticketの対象外・受入条件、control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:435、:455、:765。
- 報告（未検証）: 検証提案 — fake-port: 旧Resultの未commit／commit後ACK消失、期限切れ・session切替、完全一致とresultId・attempt・command digest・Result digestの各不一致、STALEと503の区別、claim応答消失、別operation claim、観測UNKNOWN→成功、STARTEDとOPEN Revert、各保存・送信・ACK直後のcrashを実施する。各段階で旧・新recordの内容と通知状態、mutation回数、confirmation送信条件を検証する。既存期限切れ試験はOPEN Revertを対象とし、保存UNKNOWNの通知整合性は証明しない。根拠: runner/tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:205。
- 報告（未検証）: 検証提案 — real DB: 管理された別環境で2 transactionを同期し、旧Resultが先に行をlock・commit、claimが先にcommit、claimがlocked行をSKIP、期限境界、rollback・serialization failureを検証する。前者は新claim不可、後者は旧attempt stale、曖昧な応答からは未受理を断定しないことを確認する。さらに照会とcredential revoke、session切替、generation更新、membership・binding失効を競合させ、無認可の照会結果やstale writeがないこと、digest不一致と受理済みUNKNOWNが正しく保留されることを確認する。今回は契約により実行していない。

## Follow-up

- 受理済みUNKNOWN/REJECTEDからの正式な再照合遷移、読取専用ACK照会の認可・保存identity、attempt別耐久記録とScopeをCoordinatorで確定する。
- 上記契約の確定後、別途許可された実装・検証範囲でfake-portと実DB競合試験を実施する。
