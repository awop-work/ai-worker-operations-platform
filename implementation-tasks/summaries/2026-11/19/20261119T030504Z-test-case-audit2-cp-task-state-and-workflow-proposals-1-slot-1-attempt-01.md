# test-case-audit2-cp-task-state-and-workflow-proposals-1 実行Summary

- Task: test-case-audit2-cp-task-state-and-workflow-proposals-1
- Worker: slot-1
- Attempt: acffe7e3-e066-4711-a5b9-3c0d22446213
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:05:04.131Z

## 実行結果

固定コミットが指定値と一致すること、36宣言の所在、関連する一部の要件とテスト本体を確認した。製品経路と近い代替テストの照合が完了していないため、削除可否は判定しない。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/awop-04-01-D1-transition-guard-history.test.ts|149|未判定|並行遷移時の履歴欠落・競合処理への影響を確認する必要がある|tests/integration/awop-04-01-D1-transition-guard-history.test.ts:149: テスト本体、製品のDB更新経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts|10|未判定|WAITING情報の解析とTask種別ごとのDONE条件の組合せが誤る可能性|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts:10; requirements/04-workflow.md:129; requirements/04-workflow.md:206: 各条件の製品呼出し経路と代替テストの照合が不足
- CASE|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts|60|未判定|WAITINGからの遷移時に古いTask VersionまたはExecutionを受理する可能性|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts:60; src/control-server/task-assignment/task-state-transition.ts:305: 実際の遷移入口と同条件を検証する代替テストの照合が不足
- CASE|tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts|322|未判定|WAITING情報の原子保存または新Executionでの再開が壊れる可能性|tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:322; requirements/12-acceptance-scenarios.md:81: テスト本体とDB mutation、代替テストの照合が不足
- CASE|tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts|569|未判定|Task種別に合わないDONE条件で完了する可能性|tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:569; requirements/04-workflow.md:206: テスト本体とDB mutation、代替テストの照合が不足
- CASE|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts|351|未判定|旧WAITINGデータの移行時に待機情報や関連レコードを損なう可能性|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts:351: 移行本体、fixture、代替テストの照合が不足
- CASE|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts|429|未判定|移行fixtureの待機語彙と現行契約のずれが検出されない可能性|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts:429: fixtureと移行・現行契約の実際の関係、代替テストの照合が不足
- CASE|tests/integration/awop-04-02-D0-active-controller-execution.test.ts|23|未判定|複数Controllerが同時に状態変更を行う可能性|tests/integration/awop-04-02-D0-active-controller-execution.test.ts:23; requirements/10-deployment-and-quality.md:39: ロック実装、テスト本体、近い競合テストの照合が不足
- CASE|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|66|未判定|再起動後の未照合Executionがある間にWorkerが起動する可能性|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:66; requirements/10-deployment-and-quality.md:119; src/control-server/workflow/worker-launch-gate.ts:823: テストは模擬照合の失敗・成功と起動可否を検証する。Production wiringと代替テストの照合が不足
- CASE|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|130|未判定|再起動時の未完了Execution走査やActive Controller境界が誤る可能性|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:130; requirements/10-deployment-and-quality.md:119: テストのPrisma clientは模擬であり、実DB・Production wiringを検証する代替の照合が不足
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|80|未判定|型付き提案の輸送時にTaskが意図せず変更される可能性|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:80: 提案輸送から永続化までの製品経路と代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|407|未判定|Supervisor storeの読取りと委譲がTransaction境界から外れる可能性|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:407: テスト本体と実装、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|461|未判定|複数質問やContract Draftの結果変換・保存が壊れる可能性|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:461: テスト本体とrepository経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|631|未判定|Supervisor ingressの再送により重複した結果が保存される可能性|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:631: テスト本体とDB mutation、再送を検証する代替の照合が不足
- CASE|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts|113|未判定|Claim前後で異なる宛先または検証境界が誤る可能性|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:113: テスト本体とrouting入口、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts|195|未判定|Claim、Version、RestoreまたはProject外参照を誤って受理する可能性|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:195: テスト本体とDB所有参照の読取り経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|179|未判定|Worker提案がRun Controllerの条件検査を経ずに実行される可能性|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:179; requirements/04-workflow.md:202: テスト本体と承認・実行を区別した製品経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|203|未判定|古い、または認可されない提案が現在のTaskに適用される可能性|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:203: テスト本体と認可・stale判定経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|263|未判定|直接の子Execution作成によって余分なWorkerが起動する可能性|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:263; requirements/07-conflict-and-gates.md:220: テスト本体と実際の起動経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|284|未判定|DB所有の提案gate状態や再送の直列化が壊れる可能性|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:284: テスト本体とDB transaction、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|499|未判定|Production Worker提案入口の検証または処理が壊れる可能性|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:499: 宣言名・テスト本体、Production入口、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|625|未判定|Production Worker提案入口の条件違反や再送の扱いが壊れる可能性|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:625: 宣言名・テスト本体、Production入口、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|307|未判定|不正なhandoffでTask書込みが残る可能性|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:307: テスト本体とrollback経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|353|未判定|別ProjectのTaskをhandoffに使用できる可能性|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:353: テスト本体とProject scopeを強制するDB経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|382|未判定|有効なhandoffがTask IDと原子的に保存されない、または再送で重複作成される可能性|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:382: テスト本体とcommit・再送経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|419|未判定|並行送信で複数Taskが作成される可能性|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419: テスト本体とDB競合制御、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|473|未判定|Task IDを持たないCOMMITTED予約がDBに残る可能性|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:473: DB制約とそれに到達する製品経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts|20|未判定|Project外または存在しない永続参照を使ったTask Planが受理される可能性|tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts:20: テスト本体とserver-owned参照解決、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts|191|未判定|参照読取り失敗時に提案が安全側に拒否されない可能性|tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts:191: テスト本体と読取り失敗時の製品経路、代替テストの照合が不足
- CASE|tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts|80|未判定|Task Planの内部依存関係の検証や保存、再送制御が壊れる可能性|tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:80: テスト本体とgraph検証・保存経路、代替テストの照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|89|未判定|表示状態と内部工程の語彙が混同される可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:89; requirements/04-workflow.md:65: 製品の状態受渡し経路と代替テストの照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|120|未判定|状態と工程の境界を越える値をparserが受理する可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:120; requirements/04-workflow.md:65: parserの製品入力経路と代替テストの照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|139|未判定|不明な値やaccessorを含む状態入力の解析が誤る可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:139: 当該入力が通り得る製品境界と代替テストの照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|179|未判定|表示状態と内部工程の永続化が混同される可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:179; requirements/04-workflow.md:65: テストはPrisma定義の文字列を検査する。実DBで両次元を検証する代替との照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|193|未判定|旧Taskの必須Artifact既定値または保存制約が変わる可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:193: テストはschemaとmigrationの文字列を検査する。移行条件と実DB代替の照合が不足
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|211|未判定|状態履歴と工程履歴のProject scopeや制約が壊れる可能性|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:211: テストはschemaとmigrationの文字列を検査する。履歴の実DB mutationと代替テストの照合が不足

## Findings

- 報告（未検証）: 観測: 再起動照合テストの130行は実DBではなく模擬Prisma clientを使うため、名称だけから実DB検証と判断できない。
- 報告（未検証）: 観測: 状態契約テストの179、193、211行はschemaやmigrationの文字列を検査する。これだけでは実DBの動作を検証したとはいえない。
- 報告（未検証）: 未解決: 指定宣言ごとの製品入口からDB mutationまでの到達可能性と、削除時に必要な近接代替テストは未照合。

## Follow-up

- 各未判定ケースについて、テスト本体、実際の製品経路、対象要件、近い代替テストを照合して削除可否を確定する。
