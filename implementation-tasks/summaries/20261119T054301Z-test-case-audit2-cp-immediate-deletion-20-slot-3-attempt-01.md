# test-case-audit2-cp-immediate-deletion-20 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-20
- Worker: slot-3
- Attempt: 01ccda6a-d224-421a-a3a1-89ee1cc044bc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:43:01.225Z

## 実行結果

指定コミットがHEADであることを確認し、20宣言を判定した。18件は残す、2件は削除可とし、2件は必要な証拠を確認できず未判定とした。内訳は残す16件、削除可2件、未判定2件。ファイル変更、テスト実行、DB操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。作業ツリーに差分なし。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|832|残す|旧readForReplayだけでなく、現行Result受領も使う適用判定の期限ちょうど・重複・順序を直接検査する。1084の期限超過だけでは境界を代替しない。|src/control-server/persistence/command-outbox/command-result-repository.ts:288; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1084; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|963|残す|旧Claimのattempt 99より現行Claimのattempt 1を選び、旧Execution失効後も現行Resultを適用する。旧入口と現行受領は認可を共有し、誤選択は現行受領にも影響する。|src/control-server/persistence/command-outbox/command-result-repository.ts:270; src/control-server/persistence/command-outbox/command-result-repository.ts:444; src/control-server/persistence/command-outbox/command-result-authorization.ts:430: 静的照合
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1185|残す|現行ResultとOutboxの発行済みエラーを同形の未発行エラーや別種と区別する。Outbox側の別テストは発行を確認するが、Result側を含む相互識別の代替は確認できない。|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:302; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1185; src/control-server/persistence/command-outbox/command-result-repository-support.ts:106: 静的照合
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1394|残す|別Project、空Role、離脱Membershipで認可を拒否する。近接1332はLeaseを変える検査であり、Membership失効の代替ではない。|src/control-server/persistence/command-outbox/command-result-authorization.ts:399; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1332: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|264|残す|WAITINGのretryAt省略・null・不正値を検査する。不正な期限の受理や省略時の表示不能を、近接226のwaiting整合性検査だけでは拾えない。|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:226; src/control-server/persistence/project-dashboard-read-model-reader.ts:169: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|285|残す|Artifactの利用可否が欠落した入力と同一Taskの重複を拒否する。近接226は別のwaitingとcleanupの整合性を検査する。|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:226; tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:303: 静的照合
- CASE|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts|376|未判定|実Session属性付き入力の受理と、実read modelによるroute構成を検査する。308と414が同じSession属性とroute構成を同時に保証するか確認し切れていない。|tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:308; tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:414: 追加の代替照合が必要
- CASE|tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts|458|未判定|二重のcleanupObservation.cleanupを読み失うと、その形の保存済み観測を誤表示する。486は一重の別形状であり代替ではないが、二重形状が現行または既存永続データとして発生する証拠を確認できていない。|src/control-server/workflow/dashboard-cancel-cleanup-read.ts:245; src/control-server/task-assignment/cancel-offline-race-recovery.ts:482; tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:486: 永続データの由来の確認が必要
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|108|残す|BigInt連番を文字列化する観測があり、数値変換による精度喪失を検出する。既存API試験の連番は0であり、大きい値の代替ではない。|prisma/models/request-contract.prisma:80; src/app/api/projects/[projectId]/requests/route-serialization.ts:778; tests/integration/awop-03-01-request-api/in-memory-api.test.ts:362: 静的照合
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|309|残す|承認待ちVersionがないRequestを200で返し、Contractを含めない通常PRの観測が失われる。DB側の近接ケースは通常PRの同じ入口では実行されない。|tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:226; .github/workflows/ci.yml:33; .github/actions/run-product-database-gates/action.yml:94: 静的照合
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|324|残す|本人以外のRequest読取を404で拒否する通常PRの観測。DB側の拒否ケースは通常PRの同じ入口では実行されない。|src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:107; tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:214; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|388|残す|Request APIが待機Version読取にProjectとRequestを渡す接続を検査する。実DBの代替は通常PRで実行されず、接続不良の通常検証が失われる。|src/control-server/request/request-api.ts:652; tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:181; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|356|残す|空Runner ID、不正表示名、欠落した接続状態、余分な項目の拒否を検査する。275は接続状態の組合せであり、これらの入力を網羅しない。|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:275; tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:356: 静的照合
- CASE|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|66|残す|選択候補からselectedCandidateIdを導出する観測がある。136にも導出assertionはあるが、人工的にmapを置換した候補配列であり同じ入力ではない。166は導出IDを検査しない。|tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:136; tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:166; src/app/api/projects/dashboard-read/route-serialization-integration.ts:274: 静的照合
- CASE|tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|244|残す|完全な永続化surfaceでwriterが自動接続されtransactionに到達することを通常PRで検査する。接続漏れは確認保存を利用不能にする。DB代替は通常PRで保証されない。|src/control-server/workflow/integration-confirmation-production-composition.ts:770; tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:382; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/awop-09-06-project-scoped-owner-audit.test.ts|296|削除可|旧Provider許可のmutationとAuditを呼ぶテストであり、srcとscriptsには当該repository factoryの現行呼出元がない。この宣言が検査する旧mutationを現行機能へ移す必要は確認されない。|src/control-server/persistence/provider-permission-repository.ts:859; tests/unit/awop-09-06-project-scoped-owner-audit.test.ts:296: 静的照合
- CASE|tests/unit/awop-09-06-project-scoped-owner-audit.test.ts|476,592|削除可|旧policy snapshotのcapture、STOP_WAITING Audit、rollbackを直接検査する。srcとscriptsにはsnapshot repository factoryの現行呼出元がなく、旧入口固有の観測を移設する必要は確認されない。|src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts:518; tests/unit/awop-09-06-project-scoped-owner-audit.test.ts:476; tests/unit/awop-09-06-project-scoped-owner-audit.test.ts:592: 静的照合
- CASE|tests/unit/awop-09-08-artifact-share-ingress.test.ts|220|残す|共有本体作成後のtransaction commit失敗時に、対象Artifactの識別情報を使って補償する観測。失敗時に本体が残る回帰を通常PRで検出できる。DB代替は通常PRの同じ入口では実行されない。|src/control-server/artifact/artifact-share-ingress.ts:1219; tests/integration/awop-09-08-artifact-share-transaction.test.ts:592; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/awop-09-08-artifact-share-ingress.test.ts|285|削除可|直接repositoryを渡す、またはfactoryを欠く人工的な構成の拒否を検査する。現行srcとscriptsにはこのingress factoryの組込呼出元がなく、この設定パターン自体に現行製品の故障を検出する観測は確認されない。|src/control-server/artifact/artifact-share-ingress.ts:1166; tests/unit/awop-09-08-artifact-share-ingress.test.ts:285: 静的照合

## Findings

- 報告（未検証）: 旧台帳の移設条件を確認し、対象宣言の本体、関連実装、近接テスト、確認できたCI入口を照合した。
- 報告（未検証）: 未判定の2件は、同等の現行代替または保存済みデータの由来を確認するまで削除判断を保留する。
- 報告（未検証）: 結果の内訳は残す16件、削除可2件の判定行に含まれる3宣言、未判定2件ではなく、実際には残す15宣言、削除可3宣言、未判定2宣言である。

## Follow-up

- 376行は実Session属性を伴う通常PRの代替を照合する。
- 458行は二重cleanup形状の現行書込みまたは既存永続データの由来を確認する。
