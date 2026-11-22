# test-case-audit2-cp-immediate-deletion-24 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-24
- Worker: slot-1
- Attempt: 91a8ae45-2b12-495d-88c6-890d7237f7de
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:47:26.215Z

## 実行結果

指定された29宣言を現状のまま削除できるか判定した。固定コミットと作業ツリーのHEADは一致している。判定は静的調査に基づき、テストの実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは e093d39b45979b5e05303a6bb7f6600b8e4b0c6f。作業ツリーに変更なし。
- CASE|tests/unit/membership-repository.test.ts|346|残す|必須設定時に不完全な失効callbackを拒否する観測がある。これを失うと失効通知の欠落を許し得る。部分portの検査も含むが、必須port拒否の同等な通常CI代替は未確認。|src/control-server/persistence/membership-repository.ts:695; src/control-server/project-access/project-member-removal.ts:330; src/control-server/authorization/role-permission-mutation.ts:698; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/persistence-rejection-signals.test.ts|18|残す|空入力は実route入力を再現しないが、実際の処理中にも発生するrepository固有の入力拒否を400に変換する観測がある。Transaction内での書込み防止までは証明しない。|src/control-server/persistence/human-gate-resubmission-repository.ts:510; src/control-server/persistence/human-gate-resubmission-repository.ts:529; src/app/api/projects/[projectId]/human-gates/route-serialization.ts:720: 静的照合
- CASE|tests/unit/project-context.test.ts|98|残す|親だけが別Projectの場合の拒否と両者一致の成功を確認する。68行は子の不一致と欠落を扱うが、この二条件を代替しない。|tests/unit/project-context.test.ts:68; src/control-server/persistence/project-context.ts:167; src/control-server/persistence/map-constraints/input.ts:235: 静的照合
- CASE|tests/unit/project-list-read-model.test.ts|195|残す|本人の複数有効Projectを返し、他User・脱退・失効を除外する。実DB代替は通常PRで必須実行されず、この宣言を消すと通常検証の観測が失われる。|src/control-server/persistence/project-list-read-model.ts:277; tests/integration/awop-02-02-project-list.test.ts:119; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/project-list-read-model.test.ts|274|残す|認証Sessionと正規DB行のUser不一致をMembership照会前に拒否する。実DBの同条件は手動DB gateであり通常PRの代替にならない。|src/control-server/persistence/project-list-read-model.ts:233; tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:250; .github/workflows/ci.yml:150: 静的照合
- CASE|tests/unit/project-list-read-model.test.ts|323|残す|失効SessionでMembership照会を行わず空結果を返す。DB代替は通常PRの必須gateではない。無効filterの試行は失効Sessionとの組合せであり、filter単独の検査ではない。|src/control-server/persistence/project-list-read-model.ts:233; tests/integration/awop-02-02-project-list.test.ts:197; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/project-list-read-model.test.ts|417|削除可|検査対象は内部model例外のmessage・cause・stackの正規化。現行の一覧HTTP入口は例外を捕捉して固定503を返すため、DB詳細がmodel例外に残るだけでは応答に露出しない。この宣言はrouteの503自体を検査していない。|src/control-server/persistence/project-list-read-model.ts:308; src/app/api/projects/route-implementation.ts:65; src/app/api/projects/dashboard-read/route-response.ts:27: 静的照合
- CASE|tests/unit/project-list-read-model.test.ts|434|削除可|空白Session IDは現行認証入口で拒否され、不在Sessionは失効Sessionと同じDB検索null分岐を通る。固定代替323行はその分岐で空結果とMembership未照会を確認する。323行は本報告で残す。|src/app/api/projects/dashboard-read/route-input.ts:115; src/control-server/persistence/project-list-read-model.ts:233; tests/unit/project-list-read-model.test.ts:323: 静的照合
- CASE|tests/unit/project-repository.test.ts|458|残す|ProjectまたはMembership作成途中の失敗が外側transactionから拒否として伝播することを観測する。Repository直接保存の分岐は旧fixture専用であり、fakeの復元は実DB rollbackの証明ではないが、宣言全体を消すと前二条件の通常検証を失う。|tests/unit/project-repository.test.ts:87; tests/unit/project-repository.test.ts:232; src/control-server/persistence/project-repository.ts:768; src/control-server/persistence/project-repository.ts:828: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|294|削除可|旧Browser adapterからD0への値の受渡しを観測するが、現行製品の呼出元がない。製品は別の認可組立を使用するため、この宣言は現行経路の配線故障を検出しない。323行も同じ旧adapterを使うため固定代替とは扱わない。|src/control-server/authorization/project-scope-browser.ts:260; src/auth/server-bootstrap.ts:817; tests/unit/project-scope-browser.test.ts:323: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|340|削除可|手製の旧Session投影を旧Browser adapterが拒否する観測であり、そのadapterは現行製品から呼ばれない。現行認証のSession検証をこのテストは通らない。|src/control-server/authorization/project-scope-browser.ts:260; src/auth/server-bootstrap.ts:817; tests/unit/project-scope-browser.test.ts:340: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|361|削除可|旧adapter経由のSession・Membership等の再読取を検査する。現行製品は旧adapterを呼ばず、下層の現行Project認可には失効Membershipなどを直接検査する固定テストがある。|src/control-server/authorization/project-scope-browser.ts:334; src/auth/server-bootstrap.ts:829; tests/unit/project-authorization.test.ts:363: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|474|削除可|越境record、未知操作、古い世代、不正Sessionを旧adapterで拒否するテストで、現行公開経路の拒否や状態変更を観測しない。adapter固有の現行製品観測はない。|src/control-server/authorization/project-scope-browser.ts:260; src/auth/server-bootstrap.ts:817; tests/unit/project-scope.test.ts:66: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|513|削除可|偽portによる別Userの認可結果と例外を旧adapterがDENIEDにする観測。現行製品はそのadapterを呼ばず、現行認可のDB例外正規化は別テストにある。|src/control-server/authorization/project-scope-browser.ts:260; src/auth/server-bootstrap.ts:829; tests/unit/project-authorization.test.ts:538: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|530|削除可|client roleを含む合成オブジェクトの拒否は未使用の旧adapterに限られる。現行の下層認可はclient roleを含む入力を照会前に拒否する固定テストを持つ。|src/control-server/authorization/project-scope-browser.ts:260; src/auth/server-bootstrap.ts:829; tests/unit/project-authorization.test.ts:421: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|331|削除可|credentialを含む合成verifier結果とexport一覧を検査する。製品compositionのverifierがその合成結果を返す経路や、このテストが実credentialの投影を観測する経路はない。|tests/unit/project-scope-runner.test.ts:331; src/control-server/authorization/project-scope-runner.ts:548; src/auth/server-runtime-owner.ts:449: 静的照合
- CASE|tests/unit/project-scope.test.ts|45|残す|許可判定に発行済みprincipalそのものを保持することを検査する。値が同じコピーになると後段の発行済みtoken検証に失敗し、正当な操作が拒否され得る。33行は値のdeep equalityであり参照を保証しない。|src/control-server/authorization/project-scope.ts:193; src/control-server/authorization/project-scope.ts:414; src/control-server/persistence/repository-runner-binding-input.ts:215; tests/unit/project-scope.test.ts:33: 静的照合
- CASE|tests/unit/project-scope.test.ts|82|残す|操作または両世代値の欠落をDENIEDにする。66行の未知操作・世代不一致は欠落条件を代替せず、欠落値の既定化による認可を検出できない。|src/control-server/authorization/project-scope.ts:368; tests/unit/project-scope.test.ts:66: 静的照合
- CASE|tests/unit/project-scope.test.ts|96|削除可|getter付きrecordと余分なclient-only selectorを手製の内部入力として渡す検査。現行呼出元は認証済みContextとrecordを組み立て、HTTP入力オブジェクトをそのまま渡さないため、この入力形状の固有の製品観測はない。|src/control-server/authorization/project-scope.ts:368; src/control-server/api/internal-api-auth.ts:416; src/control-server/persistence/repository-runner-binding-input.ts:215: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|602|残す|同一Project・同一Ownerの偽造認可でauthorizeとrevokeの書込み試行がともに0であることを観測する。実DB版の状態確認は試行自体を同等に観測しない。|src/control-server/persistence/repository-runner-binding-input.ts:215; tests/integration/awop-05-07-repository-runner-binding.test.ts:391; tests/unit/repository-runner-binding.test.ts:602: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|757|残す|更新後の失敗を固定エラーに変換しtransactionが失敗する経路を確認する。fakeによる状態復元は実DB rollbackの証明ではないが、この注入点を通常検証で通す同等代替は未確認。|src/control-server/persistence/repository-runner-binding.ts:795; src/control-server/persistence/repository-runner-binding.ts:834; tests/unit/repository-runner-binding.test.ts:757: 静的照合
- CASE|tests/unit/request-conversation-history.test.ts|78|残す|不完全なCONTRACT_DRAFT結果を公開parserが拒否する。126行のSAFE_STOPPED診断不正は異なる入力で、壊れた構造化返信の受理を検出しない。|tests/unit/request-conversation-history.test.ts:16; tests/unit/request-conversation-history.test.ts:126; src/control-server/request/request-production-composition.ts:814: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|54|残す|旧Commandの生成経路は現行GETにないが、そのCommandの結果acceptと適用を観測する。現行compositionは既存impact結果をacceptへ配送しており、既存保存Commandを使う同等の通常実行代替は未確認。|src/control-server/request/request-production-composition.ts:810; src/control-server/request/request-production-composition.ts:814; tests/unit/request-impact-analysis.test.ts:54: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|72|残す|会話変更後の旧結果をacceptが拒否し適用しないことを検査する。生成に旧analyzeを使う制約はあるが、現行の結果受信側で古い会話に適用する故障を検出できる。|src/control-server/request/request-impact-analysis.ts:93; src/control-server/request/request-production-composition.ts:814; tests/unit/request-impact-analysis.test.ts:72: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|92|残す|RunnerまたはSessionの交換を受信前と再読取中に起こし、旧結果を適用しないことを検査する。旧analyzeで準備するものの現行accept経路の失効条件を通る。|src/control-server/request/request-impact-analysis.ts:103; src/control-server/request/request-impact-analysis.ts:152; src/control-server/request/request-production-composition.ts:814: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|116|残す|後続Commandが存在する場合に旧結果を拒否し、fakeの適用完了を記録しないことを確認する。実DBのreceipt rollbackは証明しないが、現行acceptの最新判定を通常検証で失う。|src/control-server/request/request-impact-analysis.ts:122; src/control-server/request/request-impact-analysis.ts:128; src/control-server/request/request-production-composition.ts:814: 静的照合
- CASE|tests/unit/run-compiled-tests.test.ts|107|残す|異なるcompiled rootのDB gateも除外し、通常Unitと非gate Integrationを残す。210行は実行入口を通るがrepository-remaining rootのgateを作らず、その除外回帰を検出しない。|scripts/quality/database-gate-test-paths.ts:130; scripts/quality/database-gate-test-paths.ts:141; tests/unit/run-compiled-tests.test.ts:210; package.json:45: 静的照合
- CASE|tests/unit/runner-availability-module-boundary.test.ts|134|残す|本物のtransport errorを受理し、同じname・codeを持つ偽造Errorと継承オブジェクトを拒否する。誤認すると製品の障害分類や返却codeが変わる。属性・可変性の検査自体はその根拠ではない。|src/control-server/runner-transport/task-transport.ts:322; src/control-server/runner-transport/task-transport.ts:374; src/control-server/runner-transport/task-transport.ts:2794; tests/unit/awop-05-11-c1-task-transport.test.ts:246: 静的照合
- CASE|tests/unit/runtime-configuration.test.ts|8|残す|共有parserがloopback HTTP originを受理する唯一の指定成功入力であり、開発用APP_BASE_URLにも同じparserが使われる。48行と70行の成功入力はHTTPSでHTTP拒否の回帰を検出しない。|src/shared/runtime-configuration.ts:21; src/control-server/health.ts:22; tests/unit/runtime-configuration.test.ts:48; tests/unit/runtime-configuration.test.ts:70: 静的照合

## Findings

- 報告（未検証）: 削除可は旧Browser adapterの6宣言、旧Runner verifierの合成結果、内部Project Scopeの合成入力、Project一覧の内部例外正規化と不在Sessionの計10宣言。
- 報告（未検証）: 残す19宣言には、現行結果受信で使われる旧Commandの観測、通常PRでは代替DBテストが必須実行されない観測、および固有入力に対する単体テストを含む。
- 報告（未検証）: 実DB rollbackや実routeからrepository拒否までの結合を、fakeや直接呼出しのテストが証明しているとは扱っていない。

## Follow-up

- なし
