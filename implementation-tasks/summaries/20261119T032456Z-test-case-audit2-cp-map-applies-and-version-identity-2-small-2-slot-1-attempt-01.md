# test-case-audit2-cp-map-applies-and-version-identity-2-small-2 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-2-small-2
- Worker: slot-1
- Attempt: b2b13a6b-5dd4-4917-a202-1b1753a22394
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:24:56.359Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の9宣言を判定した。4件は残し、5件は削除可能と判断した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-08-04-map-snapshot-guard.test.ts|42|残す|保存可能なnullとCALLS・IMPORTS自己参照を現行Mapから次版へ引き継ぐ際、拒否または欠落すると別Repositoryの確定やMap適用が失敗する。公開読取の自己参照テストは引継ぎ経路の代替ではない|src/control-server/persistence/baseline-draft-map-snapshot.ts:119、src/control-server/persistence/baseline-draft-map-snapshot.ts:227、src/control-server/persistence/baseline-draft-map-transaction.ts:142、tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:597: 判定済み
- CASE|tests/unit/awop-08-04-map-snapshot-guard.test.ts|53|残す|CURRENTのRepository MapのversionNumberがMap Rootと食い違う保存状態は検索条件だけでは除外されず、拒否しなければ異なる版を引き継いで確定・適用する恐れがある。Project・Map IDや状態を検索結果内で偽装する他の反復ケースは通常のPrisma検索では発生しない|src/control-server/persistence/baseline-draft-map-snapshot.ts:141、src/control-server/persistence/baseline-draft-map-snapshot.ts:274、src/control-server/persistence/map-change-set-apply-repository.ts:1299、prisma/models/map-artifact-audit.prisma:15: 判定済み
- CASE|tests/unit/awop-08-04-map-snapshot-guard.test.ts|67|削除可|null・undefinedの必須列、空のdigest、負数や小数・安全整数超過などをPrisma取得結果に注入している。現行DBの非null・整数型・CHECKや参照制約を通る通常保存値ではなく、壊れたモック形状の検査である|prisma/models/map-artifact-audit.prisma:15、prisma/models/map-artifact-audit.prisma:66、prisma/models/map-artifact-audit.prisma:96、prisma/migrations/00000000000001_awop_table_definitions/migration.sql:1439、prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql:166: 判定済み
- CASE|tests/unit/awop-08-04-map-snapshot-guard.test.ts|87,95|削除可|アクセス時に例外を投げるgetterをモック行へ埋め込み、フィールドの読取順序を検査している。Prismaが返す通常の保存行にはこのgetterがなく、検査順の変更自体はMapの保存・適用結果を変えない|tests/unit/awop-08-04-map-snapshot-guard.test.ts:87、src/control-server/persistence/baseline-draft-map-snapshot.ts:119、src/control-server/persistence/baseline-draft-map-snapshot.ts:162、src/control-server/persistence/baseline-draft-map-snapshot.ts:202: 判定済み
- CASE|tests/unit/awop-08-06-task-impact-stages.test.ts|65|残す|Task Impactを計画から作成し、保存済み行から再構成するとき、Task・Repository・Map Version・Node・Evidence・Validationの参照が落ちると後続の検証や適用対象の識別に影響する。近い保存行テストは主にImpact IDと不正参照を検査し、全参照の保持を代替しない|src/control-server/persistence/task-plan-workflow-impact.ts:92、src/control-server/persistence/task-impact-workflow-mapping.ts:275、src/control-server/analysis/task-impact.ts:270、tests/unit/awop-08-06-verified-impact-workflow.test.ts:40、requirements/08-maps.md:168: 判定済み
- CASE|tests/unit/awop-08-06-task-impact-stages.test.ts|77|残す|Path・Symbolの重複入力や別Repository・Projectの参照を受け入れると、Task Impactが誤った対象や検証を指す恐れがある。保存行の近いテストは別Project参照を扱うが、この宣言のRepository不一致とPath・Symbol拒否を代替しない|requirements/08-maps.md:168、requirements/08-maps.md:170、src/control-server/analysis/task-impact.ts:172、src/control-server/analysis/task-impact.ts:202、src/control-server/analysis/task-impact.ts:254、tests/unit/awop-08-06-verified-impact-workflow.test.ts:56: 判定済み
- CASE|tests/unit/awop-08-06-task-impact-stages.test.ts|110|削除可|検査対象の純粋なphase遷移ラッパーは製品経路から呼ばれず、実際の永続化は条件付き更新を使う。共通制約の隣接遷移・飛び越し拒否は別テストが検査し、実DBの各段階はworkflowテストが検査する|src/control-server/analysis/task-impact.ts:299、src/control-server/analysis/task-impact.ts:318、src/control-server/persistence/task-impact-workflow-prisma.ts:397、tests/unit/awop-08-01-map-constraints.test.ts:509、tests/integration/awop-08-06-verified-impact-workflow.test.ts:225、tests/integration/awop-08-06-verified-impact-workflow.test.ts:330: 判定済み
- CASE|tests/unit/awop-08-06-task-impact-stages.test.ts|132|削除可|検査対象のImpact投影ヘルパーは製品経路から呼ばれない。実際のConflict入力ではDB検索がPLANNED・VERIFIEDを選択しBASELINEを除外するため、その動作は製品経路のテストで検証すべきであり、このヘルパーのテストは代替にならない|requirements/08-maps.md:98、src/control-server/analysis/task-impact.ts:358、src/control-server/conflict/conflict-snapshot.ts:344、tests/integration/awop-07-01-conflict-snapshot-read.test.ts:365: 判定済み

## Findings

- 報告（未検証）: 53行の維持理由は主に実際のMap RootとRepository Mapの版不一致であり、検索条件に反するモック行すべてを現実的な入力と判断したものではない。
- 報告（未検証）: 132行の削除は未統合Impactを競合判定に含める要件の削除を意味しない。製品経路のDB検索を対象に維持する必要がある。
- 報告（未検証）: 読み取り専用の調査であり、テストやDB操作は実行していない。

## Follow-up

- なし
