# test-case-audit-control-plane 実行Summary

- Task: test-case-audit-control-plane
- Worker: slot-3
- Attempt: a7a7c288-2717-490d-924d-0bd5ca7ca4f1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T15:24:03.005Z

## 実行結果

指定コミットがHEADであることを確認し、14ケースを判定した。内訳は削除可7、残す7、統合後削除可0。全Integration／Unitのguard、CI収集状況、初回Aファイルを含む全ケースの監査は未完了であり、残範囲を保持確定とは扱っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git rev-parse --verify e093d39b45979b5e05303a6bb7f6600b8e4b0c6f^{commit}: HEADは指定コミットと一致し、statusに差分表示なし。読み取り調査のみで、テスト実行・DB接続は行っていない。

## Findings

- 報告（未検証）: 【残す・guard 3件】tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:330「dedicated database configuration is required when the R4 gate is enabled」、tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts:425「dedicated database configuration is required when R7 integration is enabled」、tests/integration/awop-09-21-c14/conversation-delivery.test.ts:520「requires explicit loopback awop_test opt-in for database evidence」。各製品ケースはopt-inとURL妥当性の両方でskipされるため、guardを削除するとopt-in済みの不正URLが失敗ではなく全件skipになり得る。R4/R7は手動workflowのDB Gate、C14は通常PRのcritical DB Gateで実行される点も異なる。
- 報告（未検証）: 【残す・実DB 4件】tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:336「recreated Controller integrations reserve once and create one Task」、同:445「handoff failures remain fenced until reconciliation」。再作成後の重複Taskやhandoff失敗後のfence喪失を実DBの状態で検出する。tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts:431「restart reconciles one RESERVED row to the existing Task without creating another Task」、同:485「restart re-enumerates an IN_DOUBT row, keeps the fence closed, then converges after evidence」は再起動後の予約復旧と不確定状態を別々に検証する。これらを同等に代替する独立した実DBケースは今回確認していない。通常PRではなく手動workflowのDB Gateであり、skipだけを根拠に削除しない。
- 報告（未検証）: 【削除可・模擬保存 4件】tests/integration/awop-01-04-audit-context.test.ts:72「the persistence boundary keeps project, actor, generation, and digest context」、同:87「the persistence boundary allows a context without optional digest or metadata」、同:100「the persistence boundary rejects a decoded project and payload body before storage」、同:125「event append and record update use separate timestamp contracts」。対象のpersistEvent／persistRecordはテスト内で検証結果を再整形する関数で、製品の保存処理を呼ばない。フィールド保持、任意項目、未発行Project、時刻境界、未知入力の秘匿はtests/unit/audit-context.test.ts:65、:154、:170、:193、:257が検証し、実Storeの検証はtests/unit/audit-event-store.test.ts:132、:184、:214を残す。失うのは模擬出力のproperty不在や未知フィールド名payloadの個別例であり、実保存の安全性を確認するケースは失わない。
- 報告（未検証）: 【削除可・計測fixture 1件】tests/load/database-fair-dispatch-fixture.test.ts:24「generates protocol-accepted Execution IDs for maximum-length Task IDs」。512文字Task IDに対するExecution ID生成を確認するが、tests/load/database-fair-dispatch-fixture.ts:469はTask IDと独立したUUIDを生成時にProtocol parserへ通す。失うのは計測補助関数の最大長入力例で、製品のTask ID受理境界そのものではない。計測本体tests/load/database-fair-dispatch-measurement.test.ts:369などの利用は残す。
- 報告（未検証）: 【削除可・DB基盤 2件】tests/integration/prisma-test-db-concurrency.test.ts:212「two concurrent optimistic updates allow only one expected-version winner」は生SQLの競合確認で、製品のVersion Guardを通すtests/integration/awop-01-04-version-guard.test.ts:285が同時更新の勝者1件とVersion増分を確認する。同:237「duplicate unique fixtures are rejected and rolled back」は重複INSERT時のPostgreSQL自身のrollback確認を失うが、tests/integration/github-identity.test.ts:68が製品経路で同一GitHub IDの再利用と一意性を確認する。前者の削除はDB自体の専用確認を減らす判断であり、製品経路の実DBテストは維持する。既存監査文書には代替テストで一意索引欠落を検出した実験が記録されているが、本attemptでは再実行していない。
- 報告（未検証）: 【CIの観測】.github/workflows/ci.yml:33は通常checkをRUN_DATABASE_INTEGRATION=0で実行し、同:68のPR用critical DB Gateと同:150の手動DB Gateは対象と到達条件が異なる。scripts/quality/run-compiled-tests.ts:98はDB Gate登録済みテストをregular実行から除外するため、宣言上のskipだけで通常CIに収集されるとは判断できない。
- 報告（未検証）: 【未調査・保留】今回判定した14件以外の全ケース、全ファイルのDB guard一覧、通常CIで非収集となる宣言の網羅、初回A分類の全ファイル、残りの重複fixture／assertion、既存監査文書に記載された他の削除候補は未判定。したがって14件は監査対象全体や削除候補全体の総数ではない。要件・既存監査文書は関連箇所のみ参照し、対象全体との照合は完了していない。

## Follow-up

- 残りのIntegration／Unit／loadについて、guardと各DBケースのskip条件、コンパイル対象、PR用・手動Gateの到達条件をケースID単位で棚卸しする。
- 初回Aを含む未判定ケースを読み、代替ケースの入口からDB mutationまでと失われる検証を照合する。削除案の実施時には、対象の参照とGateを確認する。
