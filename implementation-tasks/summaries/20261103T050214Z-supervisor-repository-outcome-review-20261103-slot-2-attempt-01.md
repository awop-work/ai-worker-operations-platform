# supervisor-repository-outcome-review-20261103 実行Summary

- Task: supervisor-repository-outcome-review-20261103
- Worker: slot-2
- Attempt: 6b4ee0e4-6e61-41ea-9300-858d992c74e9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T05:02:14.096Z

## 実行結果

Draftの既存の明示的な書き込み前拒否を、実際に書き込み前と証明できる分岐へ限定して拡張し、Clarifyingにも同じ境界を導入することを提案する。書き込み後やコミット結果が不明な例外は、現在どおりSupervisorでキャッシュする。

## 変更Path

- なし

## 検証

- 指定read scopeのソース、要件、Ticket、対象unit testを静的に確認: 実施。制約に従いテスト、DB、ソケット、外部サービスは使用していない。

## Findings

- 報告（未検証）: 事実: REQ-03-06 6.1〜6.2は不足情報の確認と未回答時のDraft抑止を求め、R2/R3は現行Requestの状態・version、遅延Result、QuestionとDraftの競合、保存前の受理禁止を受入条件とする。根拠: spec/requirements/03-request-contract.md、spec/implementation-tasks/03-request-contract/tickets/AWOP-03-03-R2-pr7-clarifying-ingress-serialization.md、AWOP-03-03-R3-pr7-draft-ingress-fail-closed.md。
- 報告（未検証）: 事実: Draftは入力・proposal・scopeを準備し、所有transaction内でRequestとrequester、既存operation、状態・version、Draft IDを確認する。その後Request transitionがOPEN Questionを検査し、CAS更新後にDraftを挿入する。transitionの明示的REJECTEDはCAS前に返るが、CAS失敗は例外、CAS成功後の読取・挿入・変換も例外になり得る。根拠: src/control-server/persistence/contract-draft/contract-draft-repository.ts:529、:997、src/control-server/persistence/request-repository.ts:378、:427。
- 報告（未検証）: 事実: Draftの修正済み実装はowned repositoryの準備失敗をINVALID/SCOPE/STALEのPRE_WRITE_REJECTEDにし、transaction-bound factoryからSupervisor保存メソッドを型と実行時の両方で除外する。通常のtransaction-bound saveは明示的拒否を例外に戻して外側のrollbackを可能にする。根拠: src/control-server/persistence/contract-draft/contract-draft-repository.ts:1137、:1310、tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:758。
- 報告（未検証）: 事実: Clarifyingはtyped proposalをbatch、legacy proposalを単一createとして検証する。両経路ともRequestとrequester、状態・versionを確認してRequest versionをCAS更新し、その後Questionを挿入する。batchは既存Questionの内容と部分存在もCAS前に検査する。CAS成功後のinsert、複数insertの途中、行変換、commitの失敗は書き込みの有無を例外コードから判別できない。根拠: src/control-server/persistence/clarifying-question-repository.ts:697、:924、:1001、:1073、:1139。
- 報告（未検証）: 事実: Supervisorは再認可と現行Restore Generation・digestをreplay判定より先に検証し、同一operationを直列化する。Draftの明示的拒否はSCOPE→AUTHORIZATION_DENIED、STALE→RESULT_STALE、INVALID→RESULT_INVALIDとしてキャッシュせず、throwはコードを表示用に変換してoperation単位で保持する。Clarifyingは現在すべてのthrowを保持する。後続Resultは保存済み失敗をpreviousとしてidentity検査した後、同じ保存処理を再実行しない。根拠: src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:81、:203、:218、:269、:340、:391。
- 報告（未検証）: 事実: Clarifyingのtransaction-bound factoryはSupervisor保存メソッドを公開し、公開factoryも外部transaction runnerを受け取れる。外側のcommit前にSupervisorがACCEPTEDと判断し得るため、明示的結果の導入前にDraftと同様の所有境界が必要。現在のproduction Supervisorはrepository portを渡しておらずfail-closedで、owned repositoriesはcontext readerに渡される。別のproduction経路であるrequest-intake-result-ingressは外側transaction内でbound質問repositoryのread/list/create/resolveとbound Draft repositoryのread/save/submitを使う。根拠: src/control-server/persistence/clarifying-question-repository.ts:1060、:1380、src/control-server/request/request-production-composition.ts:666、:691、src/control-server/request/request-intake-result-ingress.ts:84、:114、:281、:331、:371、:460。
- 報告（未検証）: 提案: 第1段階でClarifying factoryをowned用の公開factoryと非公開の内部factoryに分け、外部runner引数を公開APIから除く。transaction-bound factoryはSupervisor保存メソッドを除外し、create/resolveなどの既存例外と外側transaction rollbackを維持する。production intakeの利用を変更しない。
- 報告（未検証）: 提案: 第2段階でClarifying Supervisor portにDraftと同形のPRE_WRITE_REJECTEDを追加する。入力準備全体は書き込み前なので例外の内容を読まずINVALIDに正規化し、明示的に判明したscope不一致はSCOPEとする。typed batchとlegacy単一経路の両方で、Request不在、requester不一致、状態・version不一致、batch既存値の不一致・部分存在を、それぞれ現在のSupervisor mappingに対応するSTALEまたはSCOPEとして、検査箇所から直接返す。CASが正常にcount 0を返した場合もSTALEにできるが、CAS自体のthrowや異常なcountは曖昧として扱う。既存全件一致の成功経路は維持する。
- 報告（未検証）: 提案: Draftも同様に、Request不在は現行mappingのINVALID、requester不一致はSCOPE、状態・versionや既存operationのstaleはSTALE、duplicateは現行mappingのINVALIDを、それぞれ書き込み前の分岐から直接返す。Request transitionのCAS count 0を明示的拒否にする場合はrequest-repository.tsのCAS結果から直接返し、他の利用者の既存例外契約を維持する。例外のcodeや出所を検査して再試行可能と推定しない。
- 報告（未検証）: 提案: いずれもtransaction内の明示的拒否だけを返し、transaction runner自体がthrowした場合はcommit失敗を含め従来どおりキャッシュする。CAS成功後の例外、insert途中の例外、Prisma unique違反、行変換・commit失敗、偽装されたcode付き例外は一律に曖昧として保持する。wire上の拒否コードと認可・generation検査順は変えない。
- 報告（未検証）: 提案: unit回帰はtests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts、awop-03-03-D1-contract-draft-lifecycle.test.ts、awop-03-02-requester-runner-supervisor-contract.test.tsで、typed/legacyの各拒否後の訂正再送、scopeとstale mapping、CAS count 0、外側transaction先行書き込みのrollback、bound portの除外、偽装例外・insert後throw・commit不明時の1回だけの保存、同時再送、再認可・generation失効を確認する。現在のDraft unitには偽装準備エラー、曖昧な保存、bound rollbackのケースがある。
- 報告（未検証）: 提案: 最終統合時は専用PostgreSQLでQuestion対Draftの競合を反復し、CONTRACT_DRAFTとOPEN Questionが同時に成立しないこと、CAS敗者の無書き込み、複数Question途中・Draft insert失敗時のRequest更新を含むrollback、外側transactionの先行変更のrollback、実commit失敗時の受理抑止を確認する。R2/R3の必須DB gateはskipを成功と扱わない。

## Follow-up

- 実装後、指定されたread scope外の呼び出し元とCI設定を実装担当が確認し、型検査・対象テスト・専用PostgreSQL競合検証を実施する。
