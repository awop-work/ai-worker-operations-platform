# test-case-audit2-cp-immediate-deletion-09 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-09
- Worker: slot-2
- Attempt: 1d200aab-d071-4a60-a481-3b7d5972e93b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:32:36.794Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を読み取り専用で照合した。30宣言のうち25宣言を判定し、旧Supervisorと現行Repositoryの共通処理を十分に追えなかった5宣言は未判定とした。ファイル変更、テスト実行、DB操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|129|削除可|Permission変更サービスは固定権限として書込みを拒否し、この旧変更フックを実行しない。旧フック単独の停止対象選択は現行機能の観測ではない|src/control-server/authorization/role-permission-mutation.ts:934; src/control-server/project-access/project-access-mutation.ts:436: 静的照合
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|214|削除可|全port欠落時の起動拒否は同じunit入口の221でも検査され、221は今回残す|tests/unit/awop-02-08-project-access-handoff.test.ts:221; src/control-server/project-access/project-access-mutation.ts:125: 静的照合
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|221|残す|必須portの個別欠落を許すと本番構成の安全な失敗が失われる。214は全port欠落だけで、個別欠落を代替しない|tests/unit/awop-02-08-project-access-handoff.test.ts:214; src/control-server/project-access/project-access-mutation.ts:125; src/auth/server-bootstrap.ts:1600: 静的照合
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|256|残す|本番で実際に渡すWAITING adapterがTaskに触れず失敗する観測。誤ってTaskを更新すれば権限変更中の状態を壊し得る|src/auth/server-bootstrap.ts:1603; src/control-server/project-access/project-access-mutation-adapters.ts:374; tests/unit/awop-02-08-project-access-handoff.test.ts:256: 静的照合
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|286|削除可|直接検査するin-memory waiting portは製品構成で使われず、その独自Mapの再送・競合結果は現行のDB境界の観測にならない|src/control-server/project-access/project-access-mutation-adapters.ts:302; src/auth/server-bootstrap.ts:1600: 静的照合
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|48|残す|未対応schemaVersionのcommand作成を拒否する観測が含まれる。近接する種類の検査は未対応versionを検査せず、対応外の命令を発行する退行を検出できない|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:64; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:73; src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:856: 静的照合
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|480|残す|同一operationのrequestVersion変更をpayload不一致として拒否し送信を一回に保つほか、未来世代の結果も拒否する。通常CIでこの入力の代替は確認できなかった|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:489; tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:510; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts|649|残す|発行済みcommandのpayloadに別Runnerへの転送フィールドを追加してparseを拒否させる。正常commandにフィールドがないことだけを確認する419とは入力が異なる|tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:419; src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:856: 静的照合
- CASE|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts|568|未判定|旧Supervisor結果のsaveFromSupervisorResultと、現行ingressのquestions.createが共有する保存処理を最後まで照合できていない。OPEN質問とRequest versionの観測が現行経路に有効か確定できない|tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:568; src/control-server/request/request-intake-result-ingress.ts:319: 証拠不足
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|519|未判定|本番compositionは旧SupervisorへdraftRepositoryを渡さないが、テスト中のRepository保存と現行transaction-bound保存の共有部分について同等の固定代替を確認できていない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:519; src/control-server/request/request-production-composition.ts:640; src/control-server/request/request-intake-result-ingress.ts:104: 証拠不足
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|609|未判定|不完全案拒否後の修正再送は旧Supervisorの規則だが、案の検証と保存部分が現行入口にも効く範囲を確定できていない。1065は同時削除候補である|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:609; tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:1065; src/control-server/request/request-intake-result-ingress.ts:90: 証拠不足
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|646|削除可|テストが偽装するnow例外の検査回避と旧Supervisor内の再試行は、draftRepositoryを注入しない現行compositionの受付規則ではない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:646; src/control-server/request/request-production-composition.ts:640; src/control-server/request/request-intake-result-ingress.ts:79: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|697|未判定|旧Supervisorのpre-write分類と再試行を検査する一方、欠落・別Requester・古い版・重複のRepository判定を通る。現行保存経路で共有される各判定と固定代替を十分に確認できていない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:697; src/control-server/request/request-intake-result-ingress.ts:103: 証拠不足
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|734|削除可|旧Supervisorの結果キャッシュがcommit失敗後に旧portを再呼出ししないことを検査する。現行結果予約transactionの再送を実行していない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:734; src/control-server/request/request-production-composition.ts:640; src/control-server/request/request-intake-result-ingress.ts:79: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|754|削除可|合成draft portが保存後に投げた例外を旧Supervisorがキャッシュする試験であり、現行の結果予約・確定経路を観測しない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:754; src/control-server/request/request-production-composition.ts:640; src/control-server/request/request-intake-result-ingress.ts:79: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|783|削除可|CAS・insert・commitの例外後に旧Supervisorが旧portを再実行しないことを検査する。現行ingressは外側の結果予約transactionを使うため、この旧キャッシュの観測は現行経路の保証にならない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:783; src/control-server/request/request-production-composition.ts:640; src/control-server/request/request-intake-result-ingress.ts:79: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|837|未判定|未解決質問のままDraftを保存しない観測は重要。旧Supervisorから呼ぶRepositoryのguardと現行ingressのhasUnresolved、および通常CIの同条件代替を最後まで照合できていない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:837; src/control-server/request/request-intake-result-ingress.ts:340; tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:452: 証拠不足
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|919|削除可|通常factoryの第三引数に与えた合成runnerが呼ばれないことを検査するが、factoryは第三引数を受け取らない。呼出しは現行のtransaction所有境界を切り替えない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:919; src/control-server/persistence/contract-draft/contract-draft-repository.ts:1257: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|973|残す|非CLARIFYINGと古い版の両方で拒否後もRequest状態・versionとDraft数が変わらない。実DB版は通常PRのfoundation gateでは実行されず、同じ副作用観測も不足する|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:973; tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:503; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|1004|残す|DRAFT commandとproposal resultのrequestVersion欠落をそれぞれ拒否する。版なしの受付は古い案の適用につながり、同一入力の通常入口の代替を確認できていない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:1004; src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:1024; src/control-server/request/request-intake-result-ingress.ts:94: 静的照合
- CASE|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts|1065|残す|Repositoryのsaveに不完全な案を渡し、入力不正とDraft未保存を検査する。無効な承認候補の保存を検出し、同時削除候補609を固定代替にはできない|tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:1065; tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:609; src/control-server/persistence/contract-draft/contract-draft-repository.ts:1257: 静的照合
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|149|残す|二版目追加時に旧内容とdigestが保持され版番号が増えることを通常PRで検査する。実DBの近接検査は手動foundation gateであり実行入口が異なる|tests/unit/awop-03-05-d0-contract-version-store.test.ts:149; tests/integration/awop-03-05-d0-contract-version-store.test.ts:318; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|150|残す|最新版承認後に古い未承認版へ戻らないことを通常PRで検査する。実DBの同条件は手動foundation gateであり、削除すると通常の検証から消える|tests/unit/awop-03-05-d0-contract-version-store.test.ts:150; tests/integration/awop-03-05-d0-contract-version-store.test.ts:365; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|153|残す|transaction-bound factoryで外側transactionに追加できることを通常PRで検査する。外側rollbackまで観測する実DB版は手動foundation gateであり、同じ実行入口ではない|tests/unit/awop-03-05-d0-contract-version-store.test.ts:153; tests/integration/awop-03-05-d0-contract-version-store.test.ts:384; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-05-d1-requester-approval.test.ts|347|残す|初回承認時の対象Version、Request遷移、監査対象とINITIAL metadataを確認する。実DB版への同じ監査観測の集約は未実施で、foundation gateも通常PRとは別入口|tests/unit/awop-03-05-d1-requester-approval.test.ts:347; tests/integration/awop-03-05-d1-requester-approval.test.ts:498; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-05-d1-requester-approval.test.ts|376|残す|未承認版のreadがnull、承認後readが成功し、逐次再承認でApprovalが増えないことを確認する。同時承認の実DB試験はこれら全入力を代替せず通常PRでも走らない|tests/unit/awop-03-05-d1-requester-approval.test.ts:376; tests/integration/awop-03-05-d1-requester-approval.test.ts:771; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-05-d1-requester-approval.test.ts|397|残す|Audit失敗時にApprovalとRequestを巻き戻す観測が通常PRから消える。実DB版はAudit行も検査するが手動foundation gateである|tests/unit/awop-03-05-d1-requester-approval.test.ts:397; tests/integration/awop-03-05-d1-requester-approval.test.ts:837; .github/workflows/ci.yml:152: 静的照合
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|100|残す|発行済みErrorと同形の外部生成Errorを区別する観測がある。偽装した例外を製品由来として分類する故障を検出でき、通常の保存失敗テスト793は同じ入力を与えない|tests/unit/awop-03-06-scope-inclusion.test.ts:122; tests/unit/awop-03-06-scope-inclusion.test.ts:793; src/control-server/persistence/task-plan-repository-errors.ts:103: 静的照合
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|536|残す|禁止範囲に数値を指定した通常値を拒否する。これを許すと禁止範囲を評価せず進む可能性があり、512には同じ不正型の入力がない|tests/unit/awop-03-06-scope-inclusion.test.ts:512; tests/unit/awop-03-06-scope-inclusion.test.ts:545; src/control-server/task-contract/scope-inclusion.ts:1097: 静的照合
- CASE|tests/unit/awop-03-06-scope-inclusion.test.ts|581|残す|中間の親遡りsrc/../secretsを拒否する固有入力がある。451の先頭../srcやエンコード値の拒否だけでは中間セグメントの検証漏れを検出できない|tests/unit/awop-03-06-scope-inclusion.test.ts:451; tests/unit/awop-03-06-scope-inclusion.test.ts:593; src/control-server/task-contract/scope-inclusion.ts:268: 静的照合

## Findings

- 報告（未検証）: 通常PRのcheckはDB統合を無効にして実行され、指定の03-03および03-05 foundation DB gateはworkflow_dispatchである。そのため、実DBテストの存在だけでは通常PRで動くunitテストの同等代替とは扱えない（.github/workflows/ci.yml:35、.github/workflows/ci.yml:152、.github/actions/run-foundation-database-gates/action.yml:43）。
- 報告（未検証）: 旧SupervisorへDraft Repositoryを注入するテストは、現行のRequest Conversation結果予約入口と異なる。ただし、旧入口から呼ぶRepositoryの共有処理には現行機能に効く観測があり得るため、共有範囲を確認できなかった宣言は未判定とした。

## Follow-up

- 未判定の5宣言について、旧saveFromSupervisorResultから現行のcreate/saveまでの共通関数と、通常PRで実行される固定代替のassertionを照合する。
