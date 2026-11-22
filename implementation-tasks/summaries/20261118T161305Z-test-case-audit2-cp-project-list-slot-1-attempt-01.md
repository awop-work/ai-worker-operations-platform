# test-case-audit2-cp-project-list 実行Summary

- Task: test-case-audit2-cp-project-list
- Worker: slot-1
- Attempt: 83940725-8379-4191-a5cc-a8c7b31d7057
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:13:05.670Z

## 実行結果

固定リビジョン e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の9宣言を、仕様・テスト・製品経路に照らして判定した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定リビジョンと一致。
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|195|統合後削除可|他ユーザー、離脱・失効済みMembershipの混入はProjectの漏えいや誤表示を招く。実DBケース119は複数の有効Projectと各除外条件を検証するが、通常CIではDBテストをskipするため、同ケースを必須DBゲートへ組み込んでから削除する。freezeや内部query形状は製品上の代替条件としない。|tests/integration/awop-02-02-project-list.test.ts:119, tests/integration/awop-02-02-project-list.test.ts:180, src/control-server/persistence/project-list-read-model.ts:277, requirements/02-project-access.md:115, .github/workflows/ci.yml:33
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|274|削除可|認証済みSessionのユーザーとDB行が食い違う場合、照合を失うと別ユーザーのProjectを返し得る。実DBのdashboardテストは有効な本人のProjectを確認した後、同じSession IDで異なるuserIdを渡して空結果を確認し、製品DBゲートで実行される。|src/control-server/persistence/project-list-read-model.ts:252, tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:250, .github/actions/run-product-database-gates/action.yml:87, requirements/02-project-access.md:115
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|300|削除可|未参加Projectのフィルターで結果を返すと存在漏えいにつながるが、現行の製品GETはフィルターを渡さない。実DBケース119も他ユーザーのProjectを指定して空結果を確認する。単体fakeのquery確認だけでは、Project存在照会が行われないことの実DB上の証明にはならない。|src/app/api/projects/route-implementation.ts:65, src/control-server/persistence/project-list-read-model.ts:277, tests/integration/awop-02-02-project-list.test.ts:192, requirements/02-project-access.md:117
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|323|統合後削除可|認証後にSessionが失効した場合、Membership照会が続くと権限を失った利用者へ一覧を返し得る。実DBケース119はSessionをREVOKEDに更新して空結果を検証するため、同ケースを必須DBゲートに組み込んでから削除する。無効フィルターの試行も失効Sessionを使っており、フィルター単独の拒否は検証していない。現行製品GETはフィルターを渡さない。|tests/integration/awop-02-02-project-list.test.ts:197, src/control-server/persistence/project-list-read-model.ts:233, src/app/api/projects/route-implementation.ts:65, .github/workflows/ci.yml:33
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|348|削除可|Session IDだけの不完全な認証属性はread modelで早期拒否されるが、製品GETでは認証結果の全属性を検証してからmodelへ渡す。不完全な値が製品経路を通過する故障は入口の検証に属する。|src/app/api/projects/dashboard-read/route-input.ts:115, src/app/api/projects/dashboard-read/route-input.ts:149, src/app/api/projects/route-implementation.ts:56, src/control-server/persistence/project-list-read-model.ts:71
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|417|統合後削除可|DB障害時に詳細が利用者へ漏れる、または成功として扱われると問題になる。製品routeはmodel例外を固定503へ変換するが、この単体テストはmodel境界の例外だけを確認する。削除前に、DB由来の機微なメッセージを含むmodel例外をrouteへ注入し、503と固定応答本文に詳細が含まれないことを検証する。|tests/unit/project-list-read-model.test.ts:417, src/control-server/persistence/project-list-read-model.ts:308, src/app/api/projects/route-implementation.ts:65, src/app/api/projects/dashboard-read/route-response.ts:27
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|434|統合後削除可|空白IDは製品入口のSession検証で拒否される。認証後にSession行が存在しない場合はDB検索がnullを返して空結果となり、実DBケース119の失効行も同じnull分岐を通る。同ケースを必須DBゲートへ組み込んでから削除する。|src/app/api/projects/dashboard-read/route-input.ts:115, src/control-server/persistence/project-list-read-model.ts:233, tests/integration/awop-02-02-project-list.test.ts:197, .github/workflows/ci.yml:33
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/unit/project-list-read-model.test.ts|454|残す|認証直後に別操作がidle期限を延長すると、DB側の期限が認証済み値より後になる。完全一致を要求する回帰では有効ユーザーの一覧が空になる。逆にDB側期限が短縮された場合の拒否も確認しており、近い実DBケース119は同条件を再現しない。|tests/unit/project-list-read-model.test.ts:454, src/control-server/persistence/project-list-read-model.ts:254, src/app/api/projects/route-implementation.ts:56, tests/integration/awop-02-02-project-list.test.ts:174
- 読み取り専用のソース・仕様・テスト・CI確認: CASE|tests/integration/awop-02-02-project-list.test.ts|119|残す|実DBで有効・離脱・失効・他ユーザーのMembershipと、認証後に失効したSessionを照合する。fakeの早期拒否や単一Projectの実DBケースでは、Prisma条件が実行される経路の漏えい・誤表示を同等に検出できない。現状はopt-inであり、必須DBゲート化が必要。|tests/integration/awop-02-02-project-list.test.ts:119, tests/unit/project-list-read-model.test.ts:195, tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:257, src/control-server/persistence/project-list-read-model.ts:277, .github/workflows/ci.yml:33

## Findings

- 報告（未検証）: DBテストを実行する隔離環境は準備していないため、各判定は静的な照合に基づく。
- 報告（未検証）: 通常CIはDB統合を無効にしており、対象の実DBケース119は確認した必須DBゲートの指定に含まれない。

## Follow-up

- なし
