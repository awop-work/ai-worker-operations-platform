# test-case-audit2-cp-dashboard-and-approval-review-1-small-1 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-1-small-1
- Worker: slot-2
- Attempt: e27bca78-0210-41b5-8205-54bbf3bcbe74
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:27:56.797Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の21宣言を照合した。20件は残し、1件は同じ実経路を検証するケースとの重複として削除可能と判断した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認。
- CASE|tests/integration/awop-09-01-production-composition/production-composition.test.ts|232|残す|Process-owned compositionでRequestとAuditのroute、認可、拒否、bridgeの接続が欠落すると実入口が動かないか非公開情報が漏れる。|同テスト:687,709,830,876,889,948: Request・Auditの成功と拒否をcomposition経由で確認するケース。
- CASE|tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts|250|残す|Project一覧とDashboardのDB結合、他Project拒否、Task詳細が壊れると表示漏れや越境が起きる。|同テスト:257,269,293,304,320; src/control-server/persistence/project-dashboard-read-model.ts:29: 複数の永続データを結合する経路を確認する。
- CASE|tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts|547|残す|Task未作成の初期解析Bindingが存在する場合、Task起点の結合だけになると解析状態がDashboardから消える。|同テスト:552,557,563; 同ファイル:276: 250行のTaskありケースでは検出できない。
- CASE|tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts|270|残す|表示Bindingを保存後にGroupまたはTaskから読み直す際、Project境界やtransactionが壊れると表示不整合または越境が起きる。|同テスト:275,297,319,326,333; src/control-server/persistence/task-group-dashboard-display.ts:784,903: 保存・再読込と異なるProjectの拒否を確認する。
- CASE|tests/integration/awop-09-03-c0-i2-task-group-display-upgrade.test.ts|240|残す|Migration前の既存GroupにBindingがない場合、移行後に読めないか存在しない表示名が生成される。|同テスト:222,223,253,255,261; tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:316: 通常のBindingなし表示に加えて旧schemaからの移行を確認する。
- CASE|tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts|410|残す|Cancel cleanupの進行・失敗・完了を永続観測から再読込する際に投影が壊れると、利用者に誤った状態や操作を示す。|同テスト:415,428,450,490,507; src/control-server/persistence/dashboard-operation-read.ts:753; requirements/07-conflict-and-gates.md:358: 保存済み観測の状態別投影と読み取り時の非変更を確認する。
- CASE|tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts|516|残す|再試行、通知喪失、Runner offline、順序付き観測の際に早くAVAILABLEと判定すると、整理未完了のRunnerが利用可能に見える。|同テスト:569,589,622,644,685; requirements/07-conflict-and-gates.md:358: 410行の状態別確認とは異なる再読込・観測順序を確認する。
- CASE|tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts|401|残す|既存GroupへのTask関連付けと表示Bindingの途中で失敗した際、片方だけcommitされるとTaskと表示が食い違う。|同テスト:444,461,465,483,499; src/control-server/persistence/task-plan-repository.ts:337: 既存Groupへの追加とretryを確認する。新規Group作成のrollbackとは入口が異なる。
- CASE|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts|434|残す|承認済み計画からGroup・複数Task・表示Bindingを作成し再送した際、重複や部分保存が起きると計画と表示が不整合になる。|同テスト:443,453,475,478,481,492; requirements/03-request-contract.md:96: 永続化後の再送と再起動後の再読込を確認する。
- CASE|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts|546|残す|Supervisor handoffでserver-owned Group factoryが渡らないか重複提案が受理されると、製品経路でGroup生成が接続されないか重複する。|同テスト:568,588,607,616,628; src/control-server/task-assignment/task-group-production-factory.ts; requirements/03-request-contract.md:96: 434行のrepository直接呼出しとはSupervisor入口が異なる。handoffの一部にはテスト用依存がある。
- CASE|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts|634|残す|新規Group作成transactionの途中で別接続から未commitデータが見えると、Dashboard等が部分的な計画を表示する。|同テスト:648,667,679,686; src/control-server/persistence/task-plan-repository.ts:164: commit前の可視性を検証する。rollback確認だけでは代替できない。
- CASE|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts|698|残す|新規Groupの表示Binding producerが失敗した際にPlan・Group・Taskが残ると、部分的な計画が永続化される。|同テスト:704,719,724,731,738,741; src/control-server/persistence/task-plan-repository.ts:168: 新規作成のrollbackと正常な再試行を確認する。401行は既存Groupへの追加を扱う。
- CASE|tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts|107|残す|承認後にRequesterがRequest詳細から結び付いた契約を読む際、契約が欠落するか他者・他Projectへ非公開情報が漏れる。|同テスト:181,190,214,220,255,264; requirements/03-request-contract.md:134,140: 承認前後の詳細表示とアクセス境界をrouteとDBで確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|440|残す|承認者が差し戻し、Supervisorが再提出する際に別Gateになったり履歴・監査が欠落したりすると判断経緯を追えない。|同テスト:558,608,613,622,636; requirements/07-conflict-and-gates.md:303,307: 同一Gateでの複数回のRETURN・RESUBMITと永続履歴を確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|647|残す|古いBrowser versionで判断を送信した際に拒否できないと、既存の判断を古い画面から上書きし得る。|同テスト:657,666,675; src/control-server/persistence/human-gate-decision-repository.ts:1069: 409応答と保存済みversionの不変を確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|688|残す|担当変更先がViewerの場合に保存を拒否できないと、判断権限のないユーザーが承認者になる。|同テスト:708,719,731,736; src/control-server/persistence/human-gate-decision-repository.ts:1202: 実routeから403と永続状態の不変を確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|751|残す|承認者が未割当に戻した後、旧承認者による判断を拒否しAdminによる再割当を可能にしないと、権限逸脱または処理停止が起きる。|同テスト:762,781,799,812,831,853; requirements/07-conflict-and-gates.md:301,309: 状態遷移、一覧、拒否、再割当後の判断と履歴を確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|903|削除可|未割当Gateとnullの担当変更履歴の一覧表示が壊れると担当状況を誤表示するが、同一routeとDBを使い実際の担当解除後に同じ3値を検証する751行が代替する。|同テスト:939,952; 同ファイル:762,781,793: 903行はfixtureを直接更新して同じ一覧結果を作る。751行の解除後の一覧assertionを残すことが削除条件。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|963|残す|別Projectのcontextで既知Gate IDを読む場合にscoped readが壊れると他Projectの判断情報が漏れる。|同テスト:973,974,981; src/control-server/persistence/human-gate-read-repository.ts:293,336: 永続read adapterでの越境拒否を直接確認する。
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|988|残す|一覧入口で無関係なMember、Task担当者、未割当GateのAdminを区別できないかqueryで本人を偽装できると、判断情報が漏れるか必要な担当者に見えない。|同テスト:991,996,998,1001,1005,1006; src/control-server/persistence/human-gate-read-repository.ts:301: この宣言が呼ぶのはcollection GETであり、名称にあるdirect URLの個別GETは検証していない。
- CASE|tests/integration/awop-09-04-c1-i2-human-gate-browser-composition.test.ts|157|残す|Production compositionがHuman Gateまたはsettingsのread portを提供しない、あるいは認証・認可を共有しないと、各routeの個別テストが通っても実構成で表示が使えない。|同テスト:181,191,193,200,205; src/auth/server-bootstrap.ts:1255,1275,2087: Production compositionと空のDB readを確認する。認可の全動作を単独で証明するものではない。

## Findings

- 報告（未検証）: 903行は751行の担当解除後のcollection GETと同じGate ID、未割当承認者、nullの履歴対象を確認しており、751行の該当assertionを維持すれば削除可能。
- 報告（未検証）: 988行はテスト名と異なりcollection GETを検証している。個別Gateの直接URLについては、この宣言を根拠に検証済みとは言えない。
- 報告（未検証）: 指定された制約に従いDBや実アプリを操作していないため、判定は固定HEADの静的な照合に基づく。

## Follow-up

- なし
