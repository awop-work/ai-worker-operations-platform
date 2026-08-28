# AWOP-08-01-C2: Map整合性DB Gate

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/08-maps.md` 13.4、13.6、13.10、13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-08-01-C0、AWOP-08-01-C1

## 目的

Map SchemaとDomain制約を専用DBで接続し、Version 0、Project Scope、Node lifecycle、Task Impact、Evidence参照の主要な受け入れ条件を一度に確認する。

## 対象

- [x] Repository未登録Projectの空Version 0を確認する
- [x] Repository-bound Map VersionからNode、Edge、Change Set、Task Impactを追跡する
- [x] Nodeを複数Taskから参照でき、同じNode IDがTaskごとに複製されないことを確認する
- [x] cross-project edge、Evidence、Task Impact、MERGED先を拒否する
- [x] stale基準Version、削除済み参照、未検証Evidenceだけの承認を拒否する
- [x] FixtureをTest後に安全にCleanupする

## Write Scope

- `tests/integration/awop-08-01-map-integrity.test.ts`

Schema、Migration、Domain実装、Analyzer、UIは変更しない。共通Test Runnerへの登録が必要な場合はCoordinatorへ返す。

## 対象外

- Generic Analyzer、初期解析、Draft、Remote統合、Map Change Approval、横断E2E

## 受け入れ条件

- [x] 専用`awop_test`で主要な正常系と否定系が再現できる
- [x] Test失敗時も秘密情報やRaw Payloadを出力せず、Fixture Cleanupを実行する
- [x] C0／C1と実際のMigration／DB挙動に矛盾がない

## 検証

- [x] DB Integration Test
- [x] `npm run db:test:reset`（環境が利用可能な場合）
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

- worker-2のReport、Summary、Group Branchの実差分を確認し、C2 Taskを受入済みとした。
- C2の実差分は`f2b63a2`の専用Integration Testと`77d6abd`のSummaryの2ファイルに限定されている。C0のSchema／Migration／既存TestとC1のDomain validatorは変更・Stageされていない。
- 専用`awop_test`でForward Migration、Version 0、Project境界、Node membership、複数Taskからの同一Canonical Node参照、Edge／Change Set／Task Impact／Evidence、cross-project・stale・削除済み参照・循環・MERGED先・Evidence-only拒否、Transaction Rollback、Fixture Cleanupを確認したというWorker Evidenceを確認した。
- Coordinator側でもNode.js 24系で`npm run db:generate`、`npm run typecheck`、`npm run lint`、`npm run build:spikes`、`npm test`（173件中156成功、17 Skip、失敗0）、`npm run check:decisions`、`npm run check:file-size`（失敗0、既存package-lockのWarning 1件）、C2対象のStrict compile＋非Opt-in Skip、`git diff --check`を再実行し、すべて成功した。
- C2の受入はGroup Branch上の子チケット完了を示すものであり、親Ticket完了または`main`への統合を示さない。親Ticket完了前にWave末尾の品質レビューを実施する。

### Test hardening Follow-up Coordinator Review（2026-08-27）

- Wave品質レビューで確認されたC2 Testの明示Opt-in設定、DB拒否分類、コンパイル済み実行経路の追補について、`w4-awop-08-01-c2-test-hardening-20260827`のReport、Summary、実際のGroup Branch差分を照合し、Taskを`ACCEPTED`とした。
- 追補差分は`package.json`、`tsconfig.spikes.json`、C2 Integration Test、Summaryの4ファイルに限定され、C0のSchema／Migration／Test、C1のDomain validator、既存C2の他責務は変更されていない。実装Commitは`74a319c`、Summary Commitは`5ba75a5`である。
- `RUN_DATABASE_INTEGRATION=1`で設定不備をSkipせず固定Code／MessageでFail-closedにし、DB拒否は限定したPostgreSQL／Prismaの機械可読Codeだけを制約拒否として受け入れる。Raw Error、SQL、Payload、Fixture値、接続情報は出力しない。専用npm scriptでコンパイル済みTestを再現可能に実行できる。
- Workerの専用loopback `awop_test`による明示Opt-in成功、否定系、Rollback、Cleanupを確認した。Coordinator側でもNode.js 24.15.0／npm 11.12.1で専用scriptの非Opt-in実行（DB接続なし）、無効Opt-inの非0設定Error、`npm run typecheck`、`npm run lint`、`npm test`（173件中156成功、17 Skip、失敗0）を再実行して成功した。無効Opt-inは期待どおり非0終了であり、URL／Credential値を出力していない。
- C2 hardeningの受入もGroup Branch上の追補完了を示すものであり、親Ticket完了または`main`への統合を示さない。追補後のWave末尾品質レビューと親Ticket完了前のAcceptance Gateを別途実施する。
