# test-case-audit2-cp-dashboard-and-approval-review-2-small-2 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-2-small-2
- Worker: slot-2
- Attempt: cd890243-b7db-40ee-b69e-fd50619cb75f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:30:48.196Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定15宣言を判定した。読み取り専用の調査であり、テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定された固定コミットと一致。
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|40|残す|承認済みContractが別VersionのEvidenceを明示参照すると共有表示される。参照判定を誤ると判断根拠が欠けるか、対象外Evidenceを表示する。空IDやプロパティ読取順は製品経路を代表しないため、そのassertion自体は削減候補。|src/control-server/persistence/approved-public-projection.ts:425、src/app/api/projects/[projectId]/requests/route-serialization.ts:617、tests/unit/awop-03-07-approved-public-projection.test.ts:204: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|108|統合後削除可|会話のDB連番は非負BigIntで、JSONでは文字列に変換する。大きな有効値を数値へ変換すると精度が失われる一方、不正な数値や文字列は通常のDB読取から届かない。既存の会話経路テストに安全整数を超えるDB範囲内のBigIntの文字列化を追加した後に削除できる。|prisma/models/request-contract.prisma:75、prisma/migrations/00000000000001_awop_table_definitions/migration.sql:1289、src/app/api/projects/[projectId]/requests/route-serialization.ts:778、tests/integration/awop-03-01-request-api/in-memory-api.test.ts:362: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|269|残す|Draftと承認待ちの両状態でRequesterがContractを確認する。片方の状態分岐が外れると内容を確認できない。近接するDBテストは承認待ちを通すがDraftは確認していない。|src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:127、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:136: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|309|削除可|承認待ちRequestにVersionがない場合、Requestは200で返りContractは含まれない。DBを通す近接テストが同じ状態と応答を検証する。|src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:159、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:226: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|324|削除可|本人以外の承認待ちRequest読取は404となる。実APIとDBを通す近接テストが同じアクセス拒否を確認する。内部Version読取の呼出し回数は製品上の観測結果ではない。|src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:107、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:214: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|339|残す|保存されたContract内容やRepository範囲が不整合・不正なとき、承認対象として表示せず503にする。JSON内容の破損や整合性不良は永続データの読取時に起こり得る。|src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:161、tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:339: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|388|削除可|正常なRequesterの待機Version取得でProjectとRequestがstoreへ渡される。近接DBテストは実際にVersionを保存し、同じAPI経由で対象VersionとRepositoryを取得しており、配線の欠落を検出できる。|src/control-server/request/request-api.ts:652、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:129、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:181: 判定済み
- CASE|tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts|454|残す|認可層が対象Project・利用者・操作と食い違うALLOWEDを返す異常時に、Requestや非公開Contractへ進まない。認可境界の配線や返却値の回帰に対する拒否を確認する。|src/app/api/projects/[projectId]/requests/route-implementation.ts:282、src/app/api/projects/[projectId]/requests/route-implementation.ts:324、tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:454: 判定済み
- CASE|tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts|228|残す|本番構成でHuman Gateと設定のportが自動接続されないと、承認一覧・判断や設定が利用できない。portの凍結やキー一覧は製品影響と分けて整理できるが、必要なportの構成確認は残す。|src/auth/server-bootstrap.ts:1249、src/auth/server-bootstrap.ts:2087、src/auth/server-bootstrap.ts:2150、requirements/07-conflict-and-gates.md:280: 判定済み
- CASE|tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts|272|削除可|明示bridgeの保持と不正override拒否は非本番向け注入経路の検証。本番Prismaではoverride自体が拒否され、通常の承認・設定入力からは発生しない。|src/auth/server-bootstrap.ts:1254、src/auth/server-bootstrap.ts:1309、tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts:272: 判定済み
- CASE|tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts|304|削除可|不完全な模擬Prismaでportを省略する非本番経路を確認している。本番Prismaで必須storeが欠けた場合は起動時エラーとなり、このundefined分岐には入らない。|src/auth/server-bootstrap.ts:1265、src/auth/server-bootstrap.ts:1320、tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts:304: 判定済み
- CASE|tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts|313|削除可|明示bridgeをruntime ownerの開始時に転送する非本番注入経路の確認。本番Prismaはそのbridgeを受け付けず、自動構成を使うため、承認画面の実経路には該当しない。|src/auth/server-runtime-owner.ts:531、src/auth/server-runtime-owner.ts:581、src/auth/server-bootstrap.ts:1254: 判定済み
- CASE|tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|113|残す|query・ヘッダー・追加cookieに他人のactor IDを指定しても、Session本人を返し本人のGateを優先する。なりすまし値が採用されると承認画面の本人判定と並び順が誤る。DB近接テストは本人と他者の区別を確認するが、これらの偽装入力は確認していない。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:473、tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:58、tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:343: 判定済み
- CASE|tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|142|統合後削除可|未認証と別ProjectではactorContextやGateを返さない。別ProjectはDB近接テストが同じ404本文を確認するが、未認証のcollection GETとlist未実行は同テストにない。未認証要求の403と機密データ非返却を同じ実入口の近接テストに追加後、削除できる。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:460、tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:386、tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:142: 判定済み
- CASE|tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|169|削除可|模擬repositoryが別ProjectのGateを直接返す場合のroute側拒否を検証する。実repositoryはProjectで問い合わせ、返却行もProject照合して拒否するため、この入力は通常の製品経路ではrouteまで届かない。|src/control-server/persistence/human-gate-read-repository.ts:301、src/control-server/persistence/human-gate-read-repository.ts:318、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:491: 判定済み

## Findings

- 報告（未検証）: 削除可は既存の近接検証または実製品経路に届かない入力に基づく。統合後削除可は、各CASEに記した代替検証の追加が前提。
- 報告（未検証）: DB統合テストは環境条件によりskipされるため、存在だけを実行成功の証拠とは扱っていない。

## Follow-up

- なし
