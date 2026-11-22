# test-case-audit2-cp-other-serving-boundaries-1-small-2 実行Summary

- Task: test-case-audit2-cp-other-serving-boundaries-1-small-2
- Worker: slot-1
- Attempt: 9587aec8-ba0a-415c-ba8c-27a37e7257bf
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:47:02.562Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定16宣言を、テスト本体、呼出元、製品実装、近接テストおよび関連要件と照合した。13宣言は残し、3宣言は削除可能と判定した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-03-01-request-api/database-integration.test.ts|33|削除可|テスト用生成値の安全整数性だけを検査し、製品入力を通さない。DB fixture自身が上限確認と契約パーサーを実行するため、この単独宣言の削除で製品回帰の検査は失われない|tests/integration/awop-03-01-request-api/fixtures.ts:567、tests/integration/awop-03-01-request-api/fixtures.ts:584: 判定済み
- CASE|tests/integration/awop-03-01-request-api/database-integration.test.ts|38|残す|実DBでRequest作成、会話保存、本人以外の読取拒否、撤回後の遷移拒否とAudit記録を一連で検査する。Repository単体の保存テストではAPIとAuditの接続を代替できない|tests/integration/awop-03-01-request-api/database-integration.test.ts:43、tests/integration/awop-03-01-request-api/database-integration.test.ts:74、tests/integration/awop-03-01-request-api/database-integration.test.ts:121、src/control-server/request/request-production-composition.ts:582: 判定済み
- CASE|tests/integration/awop-03-01-request-api/database-integration.test.ts|139|残す|同じVersionに対するRequester API経由の同時遷移で二重成功を防ぐ。Repository側の同時遷移はSupervisor actorを使い、API層のエラー変換とトランザクション経路を検査しない|tests/integration/awop-03-01-request-api/database-integration.test.ts:162、tests/integration/awop-03-01-request-persistence.test.ts:272、src/control-server/request/request-api.ts:703、requirements/02-project-access.md:89: 判定済み
- CASE|tests/integration/awop-03-01-request-api/database-integration.test.ts|194|残す|Audit追加後に失敗した場合、実DB上でRequestとAuditの両方が残らないことを検査する。部分コミットは監査欠落または孤立Auditを招く|tests/integration/awop-03-01-request-api/database-integration.test.ts:200、tests/integration/awop-03-01-request-api/database-integration.test.ts:223、src/control-server/request/request-api.ts:525: 判定済み
- CASE|tests/integration/awop-03-01-request-persistence.test.ts|166|残す|実DBでRequestと会話のProject・Requestキー、初期Versionおよび保存後の一覧結果を検査する。API側の成功応答だけでは保存列や一覧の整合を十分に確認できない|tests/integration/awop-03-01-request-persistence.test.ts:176、tests/integration/awop-03-01-request-persistence.test.ts:190、src/control-server/persistence/request-repository.ts:471、src/control-server/persistence/request-repository.ts:545: 判定済み
- CASE|tests/integration/awop-03-01-request-persistence.test.ts|226|残す|連続した古いVersionの書込みを拒否し、永続状態とVersionが変更されないことを検査する。同時実行テストは競合時の勝者数を対象とし、この逐次的な古い書込みを代替しない|tests/integration/awop-03-01-request-persistence.test.ts:236、tests/integration/awop-03-01-request-persistence.test.ts:247、src/control-server/persistence/request-repository.ts:420、requirements/02-project-access.md:89: 判定済み
- CASE|tests/integration/awop-03-01-request-persistence.test.ts|272|残す|別Prisma接続から同一Versionで同時遷移した場合の単一成功、競合エラー、保存Versionを実DBで検査する。API側のRequester競合とはactorと検査する永続結果が異なる|tests/integration/awop-03-01-request-persistence.test.ts:278、tests/integration/awop-03-01-request-persistence.test.ts:286、tests/integration/awop-03-01-request-persistence.test.ts:312、src/control-server/persistence/request-repository.ts:420: 判定済み
- CASE|tests/integration/awop-03-01-request-persistence.test.ts|326|残す|別Projectのcontextに既存Request IDを渡した読取、遷移、会話追加を実DBで拒否する。スコープ条件が失われると越境読取・変更につながる。APIテストの別ユーザー拒否とは境界が異なる|tests/integration/awop-03-01-request-persistence.test.ts:332、tests/integration/awop-03-01-request-persistence.test.ts:336、tests/integration/awop-03-01-request-persistence.test.ts:350、tests/integration/awop-03-01-request-api/database-integration.test.ts:74: 判定済み
- CASE|tests/integration/awop-03-01-request-persistence.test.ts|384|残す|撤回を保存statusではなくwithdrawnAtと履歴として表現し、再遷移を拒否することを実DBで確認する。API側の撤回テストは保存表現と撤回時刻を検査しない|tests/integration/awop-03-01-request-persistence.test.ts:396、tests/integration/awop-03-01-request-persistence.test.ts:407、tests/integration/awop-03-01-request-persistence.test.ts:420、src/control-server/persistence/request-repository.ts:411: 判定済み
- CASE|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts|106|残す|DRAFT commandから有効なResultを受け、同じProject contextとResultをDraft ingressへ渡す接続を検査する。接続を失うと正常な提案が保存入口へ届かない。近接するcommand単体テストはこのDraft ingress呼出しを検査しない|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:110、tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:119、tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:514、src/control-server/request/request-production-composition.ts:640: 判定済み
- CASE|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts|128|残す|選択RunnerのProject Bindingが失効しているとき、送信せず復旧操作付きWAITINGを返すことを検査する。誤って送信すると権限のないRunnerにCommandが渡る|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:128、src/control-server/request/supervisor/requester-runner-supervisor.ts:168、requirements/04-workflow.md:98: 判定済み
- CASE|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts|132|残す|Command発行後にRunnerまたはBindingが失効した場合、DRAFT Resultを拒否しDraft ingressを呼ばない。近接unitテストも再認可を検査するがCLARIFY経路であり、Draftへの副作用がないことは検査しない|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:149、tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:156、tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:544、src/control-server/request/supervisor/requester-runner-supervisor.ts:175: 判定済み
- CASE|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts|170|残す|発行後かつ初回Result受理前にRestore Generationが進んだ場合、そのResultと再送を拒否する。近接unitテストは最初から異なる世代のResult、または受理済みResultの再送を検査しており、発行後・初回受理前の変化とは異なる|tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:170、tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:609、tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:613、src/control-server/request/supervisor/requester-runner-supervisor.ts:175: 判定済み
- CASE|tests/integration/project-analysis-setup.test.ts|22|残す|実DBと構成済みRouteで現在のCLI報告、Session・Generation、権限失効、重複開始および再開を検査する。古い報告による委譲や失効後の実行、重複Bindingを防ぐ。CIでは通常checkでDB無効、専用gateはworkflow_dispatch時に実行される|tests/integration/project-analysis-setup.test.ts:124、tests/integration/project-analysis-setup.test.ts:133、tests/integration/project-analysis-setup.test.ts:153、tests/integration/project-analysis-setup.test.ts:171、src/auth/server-bootstrap.ts:1911、requirements/09-interface-and-artifacts.md:87、.github/workflows/ci.yml:33、.github/workflows/ci.yml:104: 判定済み
- CASE|tests/unit/awop-01-06-prop-correlation.test.ts|8|削除可|現行Routeが使用するのは生成projectionのcorrelationのみで、levelやeventを外部へ出力していない。実Routeテストが生成IDをRequest APIへ渡すことを検査するため、projectionの固定形状だけを確認する宣言は不要|src/app/api/projects/[projectId]/requests/route-implementation.ts:765、src/app/api/projects/[projectId]/requests/route-implementation.ts:783、tests/integration/awop-01-06-prop-correlation.test.ts:22、tests/integration/awop-01-06-prop-correlation.test.ts:65: 判定済み
- CASE|tests/unit/awop-01-06-prop-correlation.test.ts|21|削除可|余分なfieldはこのhelperの現行Route呼出しでは渡されない。共通validatorの未知field拒否と、Request API境界で副作用前に不正contextを拒否する代替テストがある|src/app/api/projects/[projectId]/requests/route-implementation.ts:767、tests/unit/correlation-context.test.ts:47、tests/integration/awop-01-06-prop-correlation.test.ts:78: 判定済み

## Findings

- 報告（未検証）: DBを使う対象テストは隔離環境を準備せず実行していない。通常CIのcheckは RUN_DATABASE_INTEGRATION=0 であり、DB検査が通常checkで成功したとは扱えない（.github/workflows/ci.yml:33）。project-analysis-setupの専用gateはworkflow_dispatch条件である（.github/workflows/ci.yml:104）。
- 報告（未検証）: Supervisorの対象テストはモック認可・送信・ingressを用いるため、判定は当該構成内の振る舞いに限る。実DBや実Runnerによる認可・配送の検証を意味しない。

## Follow-up

- なし
