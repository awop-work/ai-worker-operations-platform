# test-audit-control-plane-batch-027 実行Summary

- Task: test-audit-control-plane-batch-027
- Worker: slot-3
- Attempt: 083629fc-d561-4939-a401-708d4260aad2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:34:42.155Z

## 実行結果

静的調査で5ファイルのtest宣言18件、登録時に展開されるケース18件を確認。主分類は全18件D（現行CIでテスト本体が実行されない）。ただしDは実行状態であり価値の否定ではない。大半はDB境界、stale拒否、分離、rollback等の重要な検出を持つ。テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象5 test、package.json、tsconfig.control-plane-tests.json、CI workflow、DB gate参照、関連要求・正式Ticket: 18宣言・18登録ケースを確認。CI skipと非登録を静的に確認。テスト・DB・外部接続は実行せず。

## Findings

- 報告（未検証）: CI共通根拠: tsconfig.control-plane-tests.json:86-91 は全5ファイルをコンパイル対象に含む。package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,98-123 により通常checkはコンパイル済みtestを発見するが、.github/workflows/ci.yml:33-39 は RUN_DATABASE_INTEGRATION=0 を設定する。対象の各testはその場合skipされる。 .github/workflows/ci.yml:41-105,112-151,158-199 および .github/actions のDB gate登録には5ファイルいずれも現れず、手動workflowのDB gateにも含まれない。したがって現行CIでは18件の本体が動かずD。専用ローカルDBとopt-inを備えた個別実行では動き得るため、到達不能や無価値とは判断しない。
- 報告（未検証）: 分類数: 登録宣言18、展開後18。主分類 A=0 B=0 C=0 D=18 E=0 F=0 U=0。D以外は重複排除や廃止が確認されたという意味ではない。以下の価値評価はDと独立した二次評価で、Aは重要な実DB契約・障害検出を示し、Uは他ケースとの独自性などを断定できないことを示す。B/Eの具体的な同一境界の代替は確認できていない。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:337 — D / 価値A: Project-scoped snapshotからcontract、base commit、map version、queue、claim、reservation、hashとrevision referenceを取得できるかを実DBで検証。必須参照は implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-01-C1-conflict-snapshot-read.md:19-43 に対応。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:357 — D / 価値A: BASELINE impactを除きPLANNED impactだけが入力に入ることをDBで検証。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:401 — D / 価値A: 不在Taskのsnapshot取得失敗時、先行したproject version更新がtransaction rollbackされることを実DBで確認。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:415 — D / 価値A: repository revision更新前後を比較しchangedとREPOSITORY referenceを検出。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:436 — D / 価値A: TaskRepository base commit変更時、references不変でもhashと比較結果が変わることを確認。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:467 — D / 価値A: TaskRepository scope変更について同じくreferences不変、hash変更、changedかつchanged/missing references空を検証。base commitとは異なる保存フィールドの読み落としを検出。
- 報告（未検証）: tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts:433 — D / 価値A: 第三Taskの別repositoryのheld reservation・claimをcontext/referenceに保持しつつ物理対象を広げず、反復snapshotのhashとreference、順序反転したphysical評価のNO_CONFLICTを確認。要求根拠は implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-02-R4-pr77-reservation-repository-scope.md:13-15,39-45。
- 報告（未検証）: tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts:371 — D / 価値A: 3 Taskから各Task固有のimpact/map/evidence・canonical nodeを読み、第三Taskの影響がphysical/semantic判定に混入しないことを実DBで確認。根拠 implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-02-R1-pr77-task-snapshot-boundary.md:28-45。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:164 — D / 価値A: reservationなし初回受領のrecheckが許可され、同一Serializable transaction内でreservation作成できる。rollbackや本番receipt呼出し自体までは検証していない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:244 — D / 価値A: 永続化されたCONFIRMED_CONFLICTに偽のNO_CONFLICT入力を渡しても拒否される。related taskとdependencyも確認。unitの tests/unit/awop-07-03-conflict-decision-application.test.ts:340 は近いがmock transactionであり実DB読み出し境界の代替とは断定しない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:294 — D / 価値A: restore前の永続Decisionをsnapshot一致かつ偽のcurrent generation入力でもstaleとして拒否し、reasonと再評価を確認。テスト本体内で INITIAL_QUEUE_OR_RECEIPT、WAITING_RESUME の2 phaseを順にassertするが、登録ケースは1件。unit tests/unit/awop-07-03-conflict-decision-application.test.ts:283 は同じ両phaseをmock transactionで検査し、実DB generation変更の代替ではない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:368 — D / 価値A: decision保存後のreservation revision増加をDB再読込でstale・RESERVATION変更として検出。更新前はallowedも確認するが、同時実行raceではなく逐次更新。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:397 — D / 価値A: RELEASEDかつversion増加後にRESERVATION_REQUIRED / RESERVATION_NOT_AVAILABLEを返す。statusのみを変更した場合は検証していない。unit tests/unit/awop-07-03-conflict-decision-application.test.ts:475 はrevision一致のreleased状態を純粋評価するが実DB境界ではない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:442 — D / 価値A、ただし競合検証に限界: 2 clientのSerializable transactionでrecheck後のreservation releaseをapply終了まで待たせることを期待し、task更新前後のreleased flagをassertする。50ms待機だけではrelease transactionが実際にDB updateまで到達した証拠にならず、ロック欠落を常に検出できるとは限らない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:178 — D / 価値A: Decisionとsnapshotの保存・read・findBySnapshot・list、ID/hash/resultのDB round-tripを確認。根拠 implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-03-C0-decision-result-persistence.md:42-63。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:192 — D / 価値A: duplicate snapshot作成の拒否と、別Projectからの既存・不在Decision readが共にnullであることを確認し、分離と存在oracleを検出。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:209 — D / 価値A: stale restore generationで保存がfence拒否され、Decisionが未保存であることをDBで確認。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:234 — D / 価値A: invalid snapshot inputがtransactionを失敗させ、先行project変更とDecision挿入の双方が残らないことを確認。
- 報告（未検証）: ループの扱い: 対象5ファイルにtest登録を繰り返すループやデータ駆動登録はない。fixtureのTask a/b/cは登録ケースではない。apply.test.ts:337のphase配列 [INITIAL_QUEUE_OR_RECEIPT, WAITING_RESUME] は1 test内の2反復であり2登録ではない。
- 報告（未検証）: baseline: ユーザー提示の開始時HEAD短縮値926772fは指定baseline 926772ffe2e8b13644de942190671860012db6c7と整合するが、現在のHEADやその後の変更を独立に検証する手段は利用していない。

## Follow-up

- なし
