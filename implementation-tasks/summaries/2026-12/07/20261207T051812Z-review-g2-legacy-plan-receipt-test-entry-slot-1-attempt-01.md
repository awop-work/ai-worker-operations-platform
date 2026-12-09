# review-g2-legacy-plan-receipt-test-entry 実行Summary

- Task: review-g2-legacy-plan-receipt-test-entry
- Worker: slot-1
- Attempt: 141d6b09-c1e1-4de2-94f5-3f0dd067e0aa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:18:12.610Z

## 実行結果

旧Control Planeで本番と同じPlan・依存辺・Queueの永続化を通す既存入口は、保存済みApproval Commandに対応する、TASK_PLAN proposal付きの成功Runner Resultをconversation deliveryへ渡す経路。C14既存試験は別途Planを直接作成しており、この経路によるQueue作成を実証していない。ソース読み取りだけで判定し、実行条件の一部は未確認。

## 変更Path

- なし

## 検証

- 指定されたread scopeのソース読み取り: 完了。契約に従い、テスト、DB操作、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観測事実：既存試験との差】C14はcreateTaskPlanRepositoryに固定IDのGroup・表示producerを注入するが、workflowAdmissionを指定していない。またRunner targetとinitialTaskPlanContextReaderを注入し、Runner principalを合成してtransportを直接呼ぶ。単一Task、依存なし、plannedImpactなしのproposalをcreateInitialTaskPlanへ直接渡し、その後proposalなしのApproval Resultを配送している。Plan・Group・Taskの件数は確認するが、依存辺とQueueの作成は確認していない（tests/integration/awop-09-21-c14/conversation-delivery.test.ts:352、:377、:410、:484、:906、:938）。
- 報告（未検証）: 【観測事実：既存入口】HTTPでは /api/runner/v1/conversation/results がdelivery POSTを再exportし、deliveryはResultの検証、Bearer認証、principalとRunner ID・Session・Restore Generationの一致確認後、conversationTransport.deliverを呼ぶ（src/app/api/runner/v1/conversation/results/route.ts:1、src/app/api/runner/v1/conversation/delivery/route.ts:17）。transportは保存済みCommandのbinding、owner、ResultとCommandの整合性を検証し、Resultを予約してhandlerを呼ぶ（src/control-server/runner-transport/request-conversation-transport.ts:589）。本番compositionはDB操作repository、通常のtarget/context reader、workflowAdmission付きPlan repositoryとtransaction-bound repositoryを組み、Result handlerをacceptConversationResultへ接続する（src/control-server/request/request-production-composition.ts:473、:581、:625、:724、:813）。
- 報告（未検証）: 【観測事実：Planを作るResult】該当分岐はstatus SUCCEEDED、payload.operation TASK_CONTRACT_APPROVAL、proposalありの場合で、予約済みResultをtransaction内で適用し、createInitialTaskPlanにrestoreGenerationを渡す。通常のPlan repositoryをC14方式で差し替えず、この経路を使えばtransaction-boundの本番Plan repositoryとworkflowAdmissionに到達する（src/control-server/request/request-plan-control.ts:2550、:2643、src/control-server/request/request-production-composition.ts:732）。Resultは保存済みCommandと一致する必要があり、C14のresultDeliveryはCommand identityを引き継いだ配送例である（tests/integration/awop-09-21-c14/conversation-delivery.test.ts:377）。
- 報告（未検証）: 【観測事実：複数Taskと依存】proposalは現在のRequest・承認ContractのIDとversionに一致し、少なくとも1 Taskが必要。依存先IDは同じproposal内で明示されたTask IDでなければならず、生成後のTask ID重複も不可。複数Taskの依存を試すには依存先Taskに明示IDを付け、そのIDを別TaskのdependsOnTaskIdsに入れる必要がある（src/control-server/request/request-plan-control.ts:658、:703）。Rust側の比較対象はTask作成後にFINISH_TO_START依存辺を作り、各TaskをQueueに登録するが、これは旧TypeScript受信経路の実行証明ではない（crates/awop-control-plane/src/request_initial_plan_store.rs:80、:207）。
- 報告（未検証）: 【観測事実：DB fixtureとAdmission】Requestは承認済みで現行version、Contractは同一Requesterに結び付いた承認済みversionで、ResultのcontentDigestが一致する必要がある。proposal evidenceは承認Contractの参照に含まれ、CONFIRMEDかつ現行Generationでなければならない（src/control-server/request/request-plan-control.ts:2564、:2598）。RequesterはACTIVE membershipを持ち、REQUEST_CREATEとTASK_PLAN_REVIEWの権限条件を満たす必要がある。各TaskにplannedImpactが必要で、参照MapとEvidenceは現行GenerationでそれぞれCURRENT、CONFIRMED、Task間の物理・意味上の比較はNO_CONFLICTでなければならない。Queue admission policyが未指定ならenqueueは失敗する（src/control-server/persistence/task-plan-workflow-admission.ts:111、:135、:153、:167、:196、:214）。
- 報告（未検証）: 【観測事実：専用DBと参考fixture】C14のDB試験はRUN_DATABASE_INTEGRATION=1と、loopback上のawop_testというDB名を要求し、現行Restore Generationの存在を前提とする（tests/integration/awop-09-21-c14/conversation-delivery.test.ts:54、:133）。Rustの別のignore付き試験はlegacy migration済みの別名の隔離DBを前提とし、承認、Runner binding/session、Contract repository、Map、EvidenceとplannedImpactを含む単一Task Resultのfixtureを示す（crates/awop-control-plane/src/request_initial_plan_store.rs:470、:493、:585）。
- 報告（未検証）: 【提案】共通の合成認証を用いる試験では、C14の直接createInitialTaskPlan呼出しと試験用Plan repository・context・targetの注入を避け、本番compositionのDB repositoryとtransaction-bound repositoryを使用する。承認Commandを通常経路で保存・claimし、対応する成功Resultに複数Task、明示された依存先ID、各Taskの有効なplannedImpactを含めてdeliverする。Plan、Task、依存辺、各Queue entryおよびResult receiptを検証対象にする。
- 報告（未検証）: 【未確認】指定scope内だけでは、実際の呼出し元が有効なtaskPlanAdmission policyを供給する設定、共通合成認証の具体的な組み立て、複数Taskについて競合しないMap・Evidence fixtureの完全な作成条件を確定できない。DB接続や試験実行も禁止されているため、この構成が実環境で成功することは未検証。

## Follow-up

- 有効なQueue admission policyの本番供給元、共通合成認証の定義、Map・Evidenceの永続化条件を確認できる対象ファイルをread scopeに追加する。
