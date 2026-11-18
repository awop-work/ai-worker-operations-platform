# decision-fix-cp-db-stale-fixtures 実行Summary

- Task: decision-fix-cp-db-stale-fixtures
- Worker: slot-1
- Attempt: cdaf74b8-ad57-456d-93d2-1b7047d2bf34
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T06:51:12.267Z

## 実行結果

指定された6テストを現行の配送、Phase 1、進捗契約に合わせて修正した。局所lintと純粋なテストは成功したが、インストール済みProtocolの型定義が現行ソースと一致せず、必須のstrict compileは失敗した。実DBテストは実行していない。

## 変更Path

- tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts
- tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts
- tests/integration/awop-04-12/done-condition-fault-evidence.test.ts
- tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts
- tests/integration/awop-09-19-c5-automation-settings-api.test.ts
- tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts

## 検証

- npx eslint tests/integration/awop-04-12/{stale-duplicate-workflow-faults,finalizer-restart-snapshot-faults,done-condition-fault-evidence}.test.ts tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts tests/integration/awop-09-19-c{5-automation-settings-api,11-finalizer-settings-execution}.test.ts: 成功、診断なし。
- git diff --check: 成功。
- RUN_DATABASE_INTEGRATION=0 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/integration/awop-04-12/{stale-duplicate-workflow-faults,finalizer-restart-snapshot-faults,done-condition-fault-evidence}.test.ts: 6成功、0失敗、DB依存6件スキップ。スキップは実DB検証の成功を意味しない。
- ./node_modules/.bin/tsc -p [local path omitted] --noEmit: 失敗。6対象テストと実際の依存をstrict検査したが、インストール済みProtocolにisOperationValidationError、isClarifyingQuestionContractError、isTaskContractValidationError等がなく、関連するunknown型診断も発生。emitなし。
- npm run typecheck:control-plane-tests: 失敗。同じProtocol不一致に加え、対象外テストでも欠落exportの診断あり。emitなし。
- RUN_DATABASE_INTEGRATION=0 node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/integration/awop-04-12/{stale-duplicate-workflow-faults,finalizer-restart-snapshot-faults,done-condition-fault-evidence}.test.ts: 失敗。JITIのパス解決が有効でなく、3ファイルとも@/ importを解決できなかった。その後、JITI_TSCONFIG_PATHS=trueで再実行した結果は上記のとおり。

## Findings

- 報告（未検証）: Result生成前に既存outboxのclaimNextを通し、SENTとsentAtを検証。再起動後はACKNOWLEDGEDを期待し、事前PENDING、重複・再送、単一実行、Snapshotと認可の既存検証を保持した。
- 報告（未検証）: baselineMapUpdated=falseを保持したままDONE可能なPhase 1の例外を純粋テストで検証し、DB Evidenceの欠落条件をverifierPassedに変更した。他の必須条件、Evidenceのidentity・digest・認可・エラー検証を保持した。
- 報告（未検証）: タスクなし未claim解析をQUEUEDとし、C5のユーザー作成ごとに数値ID用sequenceを進め、C11は監査appendなしを確認する。成功応答、認可拒否、Remote再送・冪等性の検証は保持した。
- 報告（未検証）: 変更後テストSHA-256: stale-duplicate 36bbccafd9c980ed807cc96d9aa170a0cd1cf7fa3b3af838cf07ca3445b70bf3; finalizer-restart 56156c0555741364f58eef15bacf4bffabde55392670832817aca7226445f161; done-condition 0d6f1091aebafaf4ebf6ca9f98246f909ce1f8fd8f62628f18ca3ed0140f6749; dashboard 2a192fed936a1ef9b18d404fa2852f0236bac76eb33f148f1c5924a6758e8c88; C5 1dc68af118566fcf08e8c30019f34c2aefff739ece41e68ba9f68a993419bc8d; C11 014a0805050ecce06e6407322ae341955c46d2aba221bf2b4489f01145af71bc。
- 報告（未検証）: 参照した主要Source SHA-256: command-outbox-delivery.ts efd53067c9dffdd453a03545c1dd5aa5207e0ecec2cf25a1419bb60bcda5261c; command-result-repository.ts f5de6e31c1d061a533daf07a2861dbd9d03627c3e1bc3ce68b48e8c37f4f5e0b; integration-confirmation-contract.ts 8ccdbecec34cbe0825fdae0703fed674f8a057d3a4988193ec6dccce9a36b506; finalizer-safety-audit.ts 11eccd03313d7b06488eb819c89b81cbbeb5289dff1611d18c5b05aed6c2fc47。
- 報告（未検証）: 設定・ツールSHA-256: 局所tsconfig e29c0dc46b58244cd40885814cb76e2a2892765c8215aa686107780b3c0e2977; tsconfig.control-plane-tests.json 503c686392814096b746c7ba1b822705741280153e08f79c9bd8542bca5ceb38; TypeScript _tsc.js 1c59e77a54b186ec43fa7f3e0d3c4bb15ca5eb5ba43e96b1d3a267139eddd3e3; JITI register 11e95e8927697942853bc80599c990c000be9a0000156043d5fe920e1f9dabfc。Protocol common index.d.ts 11fb8ae508563f40cec951cc27fc095fc5415a1f5ae1edb7f419b56f9307e451、runner-api index.d.ts 312e104fbfaae58643b2006601bee03b3f0820faf145248d893bbd26774ebeb9、browser-api index.d.ts e17f00670a569f71e74da4e0e78444e77920ceba316b3e863721de04e7072fb3。
- 報告（未検証）: Sourceやテストのコピー、コンパイル済みemitは作成していないため、それらのコピー／emitハッシュは存在しない。上記Sourceハッシュは主要ファイルのみであり、依存全体の完全なmanifestではない。

## Follow-up

- Rootで現行Protocolの単一インスタンスを用意し、6テストと実依存をstrict・noEmitOnErrorで再コンパイルして診断ゼロを確認し、完全なSource／test／config／tool／emitハッシュを記録する。
- Root所有の新規専用awop_test DBで、上記6テストをRUN_DATABASE_INTEGRATION=1かつTEST_DATABASE_URLを専用DBに設定して実行する。配送claim、Result ACK、再起動後状態、Evidence、Dashboard、C5、C11の実DBケースがスキップなしで通ることを確認する。過去の失敗を成功扱いしない。
