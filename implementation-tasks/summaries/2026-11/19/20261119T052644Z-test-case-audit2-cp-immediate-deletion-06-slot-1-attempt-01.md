# test-case-audit2-cp-immediate-deletion-06 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-06
- Worker: slot-1
- Attempt: 99392f70-2aba-4a4a-957b-22f9c49a8417
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:26:44.072Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定30宣言のうち26宣言を判定した。残る4宣言は、現行経路で共有される検証や保存内容の不正に対する固有の観測を十分に照合できず、未判定とした。ファイル変更、DB操作、外部接続、テスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。
- CASE|tests/integration/awop-07-12-r3-close-delete-ordering.test.ts|157,220|削除可|再試行、通知喪失、offlineをメモリ上の旧sequencerで検査する。対象dispatchおよびresult関数のsrc内参照は定義のみで、現行の永続handoffを通らないため、このケースの観測は現行製品の故障を検出しない。現行経路の再配信や待機の保証を確認済みという意味ではない。|tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:139,167,220; src/control-server/workflow/finalizer/remote-cancel-close-delete-dispatch.ts:79; src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:320; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 静的照合
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|153,189,292,342,382,418,485,569,620,674|削除可|固定commit、大量tree・diff・blob、file種別、履歴commit、エラーを旧Control Plane analyzerへ直接入力する。対象analyzeGenericRepositoryのsrc内呼出しはなく、同じ処理を使うfactoryの呼出先も未接続のincremental-analysisに限られる。これらは現行Runner解析の回帰を検出しない。Runner側の同等検証の有無は調査範囲外であり、その確認を削除条件とはしない。|tests/integration/awop-08-02-generic-analyzer.test.ts:160,248,320,365,405,426,532,607,627,680; src/control-server/analysis/generic-analyzer.ts:181,192; src/control-server/analysis/incremental-analysis.ts:614,662: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|1919|残す|Edge作成失敗後に読取不能File NodeとunconfirmedItemsがDraftに残ることを確認する。失敗後に不確実性が失われると再確認時に情報が欠ける。2576行は同じ失敗注入でも通常contentを使い、この2項目を確認しない。|tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1919,1942,2576; src/control-server/persistence/baseline-draft-repository-store.ts:67: 静的照合
- CASE|tests/integration/awop-08-04-baseline-draft-persistence.test.ts|2787|未判定|不正contentと無効statusを同時に置いて拒否と履歴・Audit件数を確認する。無効statusはDB制約上の通常入力ではないが、通常statusにおける不正content拒否をこの宣言が実際に検出できるか、既存代替を含め十分に照合できていない。|tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2764,2787; src/control-server/persistence/baseline-draft-repository-transaction.ts:142; prisma/migrations/00000000000012_awop_08_04_baseline_draft/migration.sql:75: 未完了
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|211,277,334,402,480,518|削除可|Browser・Runnerの認可、Project拒否、公開拒否、入力検証、validator例外、世代不一致を旧共通middlewareに対して検査する。createInternalApiAuthMiddlewareのsrc内参照は定義のみで、テストのcallbackも現行公開入口へ接続されない。現行入口の認証・認可が十分に検証済みという判断ではない。|tests/integration/awop-09-01-auth-scope.test.ts:33,211,277,334,402,480,518; src/control-server/api/internal-api-auth.ts:654; src/auth/server-bootstrap.ts:829; src/auth/server-runtime-owner.ts:449: 静的照合
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|551|未判定|失効・期限・重複等をreadForReplayで検査する一方、この宣言はcommand replayも呼ぶ。現行Result受領と共有する認可処理およびreplay側の製品呼出しを、対象全体について照合しきれていない。|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:551,558,573,614; src/control-server/persistence/command-outbox/command-result-repository.ts:419; src/control-server/runner-transport/task-transport.ts:52: 未完了
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|846,938|未判定|旧WAITING試行への逆戻りとClaim世代をreadForReplayで確認する。readForReplay自体のsrc内利用は見つからないが、現行Result受領と共有する認可・Execution選択処理に対してこの入力が有効な回帰検出となるか、照合が不足している。|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:846,885,938,994; src/control-server/persistence/command-outbox/command-result-repository.ts:419; src/control-server/persistence/command-outbox/command-result-authorization.ts:430,496: 未完了
- CASE|tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts|260|残す|DB検証を明示的に有効化した際、不正な専用DB URLなら失敗させる。このassertを除くと同ファイルのDBケースは設定不正時にskipされ、単独実行が成功扱いになり得る。|tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts:16,36,245,260,270; .github/actions/run-product-database-gates/action.yml:88: 静的照合
- CASE|tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts|391|残す|DB検証を有効化した際の不正URLを失敗にする。同ファイルのDBケースは設定不正時にskipされるため、この単独実行入口からassertを失うと設定不良が成功扱いになり得る。|tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts:16,36,391,401; .github/actions/run-product-database-gates/action.yml:91: 静的照合
- CASE|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts|424|残す|DB検証を有効化した際の不正URLを失敗にする。同ファイルのDBケースは設定不正時にskipされるため、この単独実行入口からassertを失うと設定不良が成功扱いになり得る。|tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:22,42,424,434; .github/actions/run-product-database-gates/action.yml:92: 静的照合
- CASE|tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts|99|残す|DB検証を有効化した際の不正設定を失敗にする。同ファイルの製品ケースはDB利用不可時にskipされるため、単独実行で検証未実施が成功扱いになる差分が残る。|tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:99,107; .github/actions/run-product-database-gates/action.yml:100: 静的照合
- CASE|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts|432|残す|DB検証を有効化した際の不正設定を失敗にする。同ファイルの製品ケースはDB利用不可時にskipされるため、この単独実行入口からassertを失うと設定不良が成功扱いになり得る。|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:28,51,432,440; .github/actions/run-product-database-gates/action.yml:101: 静的照合
- CASE|tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|335|残す|DB検証を有効化した際の不正設定を失敗にする。同ファイルの製品ケースはDB利用不可時にskipされるため、この単独実行入口からassertを失うと設定不良が成功扱いになり得る。|tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:16,39,335,343; .github/actions/run-product-database-gates/action.yml:103: 静的照合
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|578|残す|通常PRでGETのWAITINGからPOSTのCONFIRMED、再検査指示、version更新、秘密内容の非露出をroute経由で確認する。近接する実DBケースは通常PRではDB無効のため同じ入口の代替にならない。削除すると通常検証で確認操作が壊れる回帰を見逃し得る。|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:578,605; .github/workflows/ci.yml:35: 静的照合

## Findings

- 報告（未検証）: 判定は削除可18宣言、残す8宣言、未判定4宣言。指定外の宣言は判定していない。
- 報告（未検証）: 旧台帳の移設条件を確認した。未接続helperのケースは、現行機能の不足をその旧ケースが検出できるとは扱わず判定した。
- 報告（未検証）: DB設定を確認する6宣言は製品動作そのもののテストではないが、それぞれの単独実行で設定不良による全skipを失敗にする固有の観測として残す。
- 報告（未検証）: 未判定4宣言では、共有される現行の認可・選択処理、および不正contentの実際の拒否経路について追加の静的照合が必要。

## Follow-up

- 未判定の4宣言について、テスト本体全体と共有関数の現行呼出し、近接する既存テストおよび実行入口を照合する。
