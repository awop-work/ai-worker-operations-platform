# control-baseline-repository-native-errors-20261104 実行Summary

- Task: control-baseline-repository-native-errors-20261104
- Worker: slot-2
- Attempt: ca75902d-1934-4916-809e-4451ccfaad33
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T19:22:42.576Z

## 実行結果

保存済みデータの変換処理から不変条件違反用の独自エラー wrapper を一部除去し、偽装された競合コードと監査・ID生成・時刻取得の例外を失敗として扱うよう修正した。対象テストは成功したが、BaselineDraftRepositoryError family と競合の結果型への移行は残っており、受入条件は未達。

## 変更Path

- src/control-server/analysis/baseline-draft-lifecycle.ts
- src/control-server/persistence/analysis-binding-repository-mapping.ts
- src/control-server/persistence/analysis-binding-repository-store.ts
- src/control-server/persistence/baseline-draft-repository-mapping.ts
- src/control-server/persistence/baseline-draft-repository-store.ts
- src/control-server/persistence/baseline-draft-repository-transaction.ts
- tests/baseline-analysis-api/route.test.ts
- tests/integration/awop-08-04-baseline-draft-persistence.test.ts
- tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts
- tests/unit/awop-08-04-analysis-binding-store-guard.test.ts
- tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts tests/unit/awop-08-04-analysis-binding-store-guard.test.ts tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts tests/baseline-analysis-api/route.test.ts: 成功: 40件、失敗・skipなし。
- RUN_DATABASE_INTEGRATION=0 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test --test-name-pattern='Draft identifier factory exceptions|Audit exceptions with Prisma conflict codes|Draft binding, lifecycle Audit|confirm rejects a Draft whose current|only the saved analyst can edit or submit a Draft|invalid stored Draft data|Audit append failure rolls back|missing Audit port fails closed' tests/integration/awop-08-04-baseline-draft-persistence.test.ts: 成功: DB接続を無効にした模擬トランザクション8件、失敗・skipなし。
- RUN_DATABASE_INTEGRATION=0 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test --test-name-pattern='^(?!real PostgreSQL)' tests/integration/awop-08-04-baseline-draft-persistence.test.ts: ID生成・時刻取得の例外分離を追加する前の実行: 模擬テスト22件成功、実PostgreSQLテスト4件skip。DB検証の成功とは扱っていない。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts tests/unit/awop-08-04-analysis-binding-store-guard.test.ts tests/baseline-analysis-api/route.test.ts: 最初の実行は27件成功、1件失敗。ルートテストの模擬リポジトリが通常オブジェクトを正規の競合として投げていたため修正し、その後の5ファイルの再実行では40件すべて成功。
- ./node_modules/.bin/eslint src/control-server/analysis/baseline-draft-lifecycle.ts src/control-server/persistence/baseline-draft-repository-transaction.ts src/control-server/persistence/baseline-draft-repository-store.ts src/control-server/persistence/analysis-binding-repository-store.ts src/control-server/persistence/analysis-binding-repository-mapping.ts src/control-server/persistence/baseline-draft-repository-mapping.ts tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts tests/unit/awop-08-04-analysis-binding-store-guard.test.ts tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts tests/baseline-analysis-api/route.test.ts tests/integration/awop-08-04-baseline-draft-persistence.test.ts: 成功。
- git diff --check: 成功。
- npm run typecheck:repository-remaining: 失敗。既存のProtocol export不一致と対象外のinternal-api-auth.tsの型エラー。今回変更したファイルのエラーは出力されなかった。
- npm run typecheck:control-plane-tests: 失敗。既存のProtocol export不一致によりInternalApiResultおよびRunner APIのvalidatorが解決できない。

## Findings

- 報告（未検証）: baseline-draft-repository-errors.tsのfactory・predicate・failRepositoryErrorと、入力、snapshot、transaction、store、lifecycleの利用箇所が残存する。競合を明示的な結果型で伝える移行は未実施。
- 報告（未検証）: コード上、PrismaのSerializable競合がtransaction callbackの外側、特にcommit時に発生すると、現在のBaseline Draft storeでは分類されず、lifecycleで409ではなく失敗として伝播する可能性がある。実DBでは未検証。
- 報告（未検証）: 更新後にstaleや競合を検出する経路があるため、残作業では結果をtransaction callback内から返すだけではなく、rollbackを確保してから競合結果を返す必要がある。
- 報告（未検証）: 共有snapshotはwrite scope外のmap-change-set-apply-repository.tsからも利用され、Analysis Bindingのport定義とRunner adapterも指定read scope外にある。利用契約を確認せず全面移行することはできなかった。
- 報告（未検証）: 実DB、ブラウザ、外部サービスの検証は実施していない。Prisma競合エラー型のテストは模擬例外によるもの。
- 報告（未検証）: 変更した2つのmappingファイルは227行から221行、235行から229行となり、不要になった不変条件用wrapperを削除した。大規模なintegration testファイルは変更周辺のみ確認し、分割していない。
- 報告（未検証）: 検索globが指定read scope外のawop-08-04 unit testにも及び、対象外ファイルの参照行2件を表示した。対象外ファイルの変更はない。
- 報告（未検証）: 型検査中のpsによるプロセス診断はoperation not permittedで拒否され、迂回していない。型検査コマンド自体は終了結果を取得した。
- 報告（未検証）: 既存の未コミット差分を保持した。変更した2つのanalysis-binding guard testは作業開始時から未追跡だった。

## Follow-up

- 残りの移行に先立ち、src/control-server/analysis/initial-analysis.ts、src/control-server/runner/initial-analysis-runner-transport.ts、tests/unit/awop-08-04-initial-baseline-server-contract.test.tsの読取範囲、および必要に応じてこれらとsrc/control-server/persistence/analysis-binding-repository-contract.ts、src/control-server/persistence/map-change-set-apply-repository.tsの書込範囲を確認・拡張する。
- 競合の結果型、transaction中断、commit時のPrisma競合分類を接続し、残る独自エラーfamilyと直接利用側を一体で撤去する。
- Protocol export不一致を解消した環境で型検査を再実行し、最終グループ検証で専用Test DBによる競合・監査・rollbackの原子性を確認する。
