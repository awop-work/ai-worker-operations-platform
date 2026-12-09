# review-c4-existing-fixture-cleanup 実行Summary

- Task: review-c4-existing-fixture-cleanup
- Worker: slot-1
- Attempt: e92898fb-cfaa-4b4d-b54d-0c6c1a567162
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T07:21:36.998Z

## 実行結果

公開HTTP経路のlast-slot競合を検証するための実装手順を整理した。既存fixtureは単一transaction内でpersistを直接呼ぶため、そのままでは独立接続または公開handlerの検証にならない。peerのQueue投入方法と競合到達を決定的に観測する手段は、指定された読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定されたソース、migration、C4 ticketの読み取り: 完了。DB接続、テスト実行、ファイル変更は行っていない。既報の0件テストについて再実行していない。

## Findings

- 報告（未検証）: 観察: crates/awop-control-plane/src/browser_deletion.rs:23 はproject_deletion.rsをmoduleとして読み込み、:25でPROJECT_TABLESをpub(crate)として再公開する。同一crateのunit testからcrate::browser_deletion::PROJECT_TABLESを参照できる。外部integration testからはpub(crate)のため直接参照できない。
- 報告（未検証）: 観察: crates/awop-control-plane/src/project_deletion.rs:409 の一覧は、対象fixtureについてresults→commands、impacts→evidence、queue→tasks→groups→plans、approvals→contract versions→roots、bindings→repositories、memberships→rolesの順で子を先に削除する。ただし全schemaに対する普遍的な子優先順とは断定できない。例えば指定migration.sql:959のtask_group_assignmentsは一覧にないため、fixtureで作成しないことを確認する必要がある。project_deletion.rs:270は一覧の前にAuditを別扱いする。
- 報告（未検証）: 提案: 生成した一意IDを親testで保持し、fixture setupと検証をtokio::spawnの子taskで行う。子taskのJoinHandleをawaitして成功・panicのどちらも受け取り、peer transactionを確実に終了させ、接続中のHTTP taskも完了またはabortしてawaitした後、別transactionで各fixture projectについてPROJECT_TABLESを順番にDELETE WHERE project_id=$1し、projectsを削除する。その後、各runnerのrunner_sessions、runner_device_credentials、runnersをそれぞれrunner_idまたは生成IDで削除し、最後にusersをuser_idで削除する。cleanup結果を検証してから元のJoinErrorを再送出する。固定IDの既存fixtureを流用すると並行実行や残骸と衝突する。
- 報告（未検証）: 提案: IDの例は同じ一意suffix Uを使ったc4-user-U、c4-runner-U、c4-runner-U-session、c4-runner-U-credential、c4-caller-project-U、c4-peer-project-Uとし、各projectのrequest、contract、map、task、command、resultもそれぞれ同じUとcaller/peerの区別を含む名前で生成・保持する。productionが生成するgroup、display binding、queue entryなどはproject_idで削除できる。既存実装の生成箇所はrequest_initial_plan_store.rs:55、:68、:223。project外のsession、credential、runner、userはproject_id削除では消えない。
- 報告（未検証）: 制約: AuditはPROJECT_TABLESに含まれず、migration.sql:1226ではprojectおよびtaskを参照する。今回のfixtureがAuditを作らないことを確認し、存在すれば黙って削除せずcleanup失敗として報告する。production project deletion APIやその外部ledgerはfixture cleanupに不要である。backup_projects.rs:94の一覧再利用はstaged archive向けであり、live DBのAudit削除方法を証明しない。
- 報告（未検証）: 観察: request_initial_plan_store.rs:470の既存ignored testはsetupから最後のrollbackまで同じtransactionにあり、:645以降はpersistを直接呼ぶ。:629のPROCESSING resultも直接挿入している。これをcommitして公開テストに使う場合、その未期限切れreceiptはrunner_conversation_delivery.rs:300でUnavailableになるため、その部分は公開呼出しのsetupに含めない。現状では認証用runner_device_credentialsもない。
- 報告（未検証）: 提案: 既存fixtureのContract、Map、Evidence、command、resultの材料を一意ID化してコミットし、runner_session_http.rs:443のHMAC credential setupと、http.rs:151およびrunner_session.rs:204のrouterを用いてPOST /api/runner/v1/conversation/deliveryを実行する。RunnerSessionState::with_initial_plan_admissionで測定済みpolicyを渡す。producerの証拠はHTTP応答と、その後のTask、Planned Impact、Conflict Decision、QueueおよびreceiptのDB状態で取得し、QueueやNO_CONFLICTの直接seedをproducer成功の証拠にしない。
- 報告（未検証）: 観察: 認証はrunner_session.rs:280でgenerationをFOR SHAREし、request_initial_plan_store.rs:247のFOR UPDATE NOWAITが競合を検出する。runner_conversation_delivery.rs:91と:139は失敗transactionをrollbackしてから別transactionでFOR UPDATEを待つ。peerが最初からgenerationにFOR UPDATEを保持するとHTTP認証自体が待機し、NOWAIT到達の試験にならない。またpeerとcallerが同じprojectを使うとrunner_conversation_delivery.rs:259のproject lockで先に競合する可能性があるため、別projectを使う。
- 報告（未検証）: 提案: 独立peer transactionでcurrent generationにFOR SHAREを取得し、別projectの有効なTaskに対応する最後のservice Queue slotを同transactionで消費する。callerの1 Task分について、peer投入前には許可され投入後には拒否されるよう、既存のservice usageと有効なpolicyを確認して設定する。callerのHTTP requestを起動し、peer終了前に単に応答が未完了であることだけでなく、NOWAIT失敗後の別connectionによるgeneration FOR UPDATE待ちに到達したことを決定的な観測点で確認する。peer commit後はcapacity拒否とcaller側の部分書込みなし、peer rollback後はHTTP成功と実producerによるQueue・Impact・Decision・receiptを確認する。各branchは別fixtureと独立したpeer transactionで実施する。
- 報告（未検証）: 未解決: peerのslot消費を、禁止された直接Queue seedをproducer証拠と誤認せず、かつ正規のQueue遷移として作る具体的な既存producerの入口は指定範囲から確定できない。peerで通常のinitial-plan producerを実行するとgenerationのFOR UPDATEを保持するため、callerは認証時のFOR SHAREに到達できず、この競合構成には使えない。観測用connectionの識別と待機状態の決定的な取得方法、policyの実効上限も同様に未確認である。単なるsleepや未完了assertだけではNOWAIT到達を証明しない。
- 報告（未検証）: 最初のWorker deliverableの提案: 既存compiled fixtureを再利用したunit-test内の一意ID化、認証材料と公開router、panic後も実行される限定cleanup、および独立peerのcommit・rollback両branchを含むcompiled test本体と、実行対象としてそのtestが列挙される証拠を返す。上記のpeer投入と観測点が未確定のままなら、その前提不足を明記し、公開last-slotの成功やC4受入完了と報告しない。C4 ticketはQueue・Impact・Conflictの成功状態の直接seedを禁止している。

## Follow-up

- Workerは正規のpeer Queue投入経路と、NOWAIT後の待機到達を識別できる観測手段を、許可された範囲のソースと環境条件で確定する。
