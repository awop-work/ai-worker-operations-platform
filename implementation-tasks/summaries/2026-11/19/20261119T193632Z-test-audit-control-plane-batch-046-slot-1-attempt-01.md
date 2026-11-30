# test-audit-control-plane-batch-046 実行Summary

- Task: test-audit-control-plane-batch-046
- Worker: slot-1
- Attempt: 21fb1822-e15c-49c7-a840-a783b8f95828
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:36:32.460Z

## 実行結果

静的調査: test宣言5件、runtime登録5件。主分類 A=3、U=2、B=C=D=E=F=0。登録を生成するループはない。テスト実行・ファイル変更は行っていない。CIで実行されないこととテストの価値は別軸であり、少なくとも4件は現行CIで実行されない一方、ローカルの明示実行は可能。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、CI workflow、gate action・runner・fixture、関連requirements・unit test: 実行せずに宣言・assertion・CI条件を調査。テストは契約により未実行。

## Findings

- 報告（未検証）: tests/integration/prisma-table-definitions.test.ts:95 — U: migration履歴、table集合、backup payloadの列・check・index、assigneeのFK、replay列、partial index数、current generation、provider permissionの列・index・FK・checkを一つの登録で確認。永続化・権限境界に関わる検知と、名称・数・順序など実装詳細への依存が混在するため一括してAまたはCとは判定できない。CI未実行というD的側面もある。
- 報告（未検証）: tests/integration/prisma-table-definitions.test.ts:635 — U: account名欠落と負のrestore generationのINSERTをそれぞれ拒否することを検証。helperの同ファイル:41-62は違反INSERTが何らかの例外を出したことを確認するが、DB制約の種類やエラーコードは確認しないため、別のSQLエラーでも成功し得る。制約検出の価値と代替検証の十分性は未確定。CI未実行というD的側面もある。
- 報告（未検証）: tests/integration/project-analysis-setup.test.ts:22 — A: 実PostgreSQLとproduction compositionを通し、権限catalog欠落・CSRF拒否、repository登録とaudit、現在のCLI/Runner認証、古いsession/generationの拒否と無変更、開始、重複開始時の単一binding/単一delegation、draft再開、membership・binding失効を連続検証する（同:90-190）。requirements/08-maps.md:130-142、requirements/09-interface-and-artifacts.md:87-97に関係する重要フロー・認可・stale・冪等性。外部GitHub応答とRunner delegationはスタブであり実サービス検証ではない。workflow_dispatchで専用gateに登録され、PR gateではない。
- 報告（未検証）: tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:198 — A: PostgreSQLからcode graph/impact mapのnode・relation・evidenceを投影し、別Projectが空、commit不一致で読取拒否、routeが503を返すことを検証（同:206-264）。routeの認証・認可はスタブで、実認可境界の検証ではない。CI未実行というD的側面もある。
- 報告（未検証）: tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:271 — A: 実DBに保存された解析progressを読み、commit、root version、map version/digest、restore generation、revoked binding、failed/expired、別Projectのrepository不可を確認（同:283-325）。tests/project-maps/viewer-progress.test.ts:67-76は同じ複数の不一致条件をunitで検証するが、実DBからの読取・投影と複数の追加結果までは同一境界でないため、この複合ケース全体をEまたはBとしない。CI未実行というD的側面もある。
- 報告（未検証）: ケース生成: 5件すべて直接test呼出しで登録。schemaテスト内のexpectedTables、index、FK等のループは1登録内の複数assertion。map-read:299-305の4反復パラメータは {baseCommitSha:'old'}、{baseMapRootVersion:0}、{baseMapVersionId:null,baseSourceDigest:null}、{baseSourceDigest:'old'} であり、4件の独立testではない。fixture生成ループもtest登録を増やさない。
- 報告（未検証）: CI根拠: package.json:43-45,52とscripts/quality/run-compiled-tests.ts:44-60,98-122はcompiled testsを発見しgate登録を除外する。 .github/workflows/ci.yml:33-39はregular checkでRUN_DATABASE_INTEGRATION=0を指定。project-analysis-setupは同:112-151のworkflow_dispatch専用gateに記載され、tests/fixtures/pr-integration-database.ts:12-19,50-66がopt-inを1にして実行する。schemaとC19 mapはworkflowおよびfoundation/workflow/productのdatabase-gate登録から見つからず、regularではskipされ、PR・dispatchの明示database gateでも対象外。明示opt-inによるローカル実行は可能なので到達不能や無価値とは断定しない。
- 報告（未検証）: 分類上DはCI未実行という実行状態として4件に重複付記し、一次分類の件数には二重計上しない。schemaに期待されるmigration履歴の固定値は変化に脆いが、永続データ互換性を検討せずFとはしない。
- 報告（未検証）: 基準926772ffe2e8b13644de942190671860012db6c7は依頼で提示されたもの。Git HEADや差分はこの環境の利用可能な読取ツールでは照合しておらず、後続変更の有無は未確認。既存audit分類は参照していない。

## Follow-up

- schema 2件は別テストの同一DB境界・故障検出範囲、およびDB制約エラーコードの識別を追加調査してから分類を確定する。
- CI未実行4件のgate追加または検証配置変更の要否を、実行コストと維持すべき実DB保証を踏まえて検討する。
