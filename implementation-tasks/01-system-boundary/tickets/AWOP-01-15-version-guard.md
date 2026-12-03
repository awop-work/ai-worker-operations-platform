# AWOP-01-15: Version Guard

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 18.2
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-01-04
- 依存：AWOP-01-02、AWOP-01-03の親Gate、AWOP-01-05、AWOP-13-05

## 目的

Expected Version一致更新を共通永続化入口へ集約し、stale／future Versionを安定した拒否結果で扱う。

## 対象

- [x] Expected Versionを条件にした更新とVersion加算を一つの入口へまとめる
- [x] stale／future Versionを副作用なしに拒否する
- [x] 更新成功時だけVersionと更新時刻を進める
- [x] 競合結果から他Projectの存在やRecord内容を推測できないようにする

## Write Scope

- `src/control-server/persistence/version-guard.ts`
- `tests/unit/version-guard.test.ts`
- `tests/integration/awop-01-04-version-guard.test.ts`

Schema、Migration、既存Test、共有barrelの変更が必要な場合は実装せずCoordinatorへ返す。

## 対象外

- Workflow状態遷移、Operation Replay、Claim／Leaseの業務排他規則
- DB SchemaのVersion列追加やMigration変更
- Controller、Runner Journal、通信Endpoint、横断E2E

## 受け入れ条件

- [x] 同じExpected Versionの競合更新で成功は1件だけになる
- [x] 成功時のVersion加算は1回だけである
- [x] stale／future Versionを拒否し、失敗時に状態を変更しない
- [x] 拒否結果がSecret、Token、Payload本文、絶対Pathを含まない

## 検証

- [x] Unit Test
- [x] 2 Clientの同時Expected Version更新DB Test
- [x] stale／future、変更なし失敗、更新時刻の否定Test

## 実装メモ

既存のAWOP-13-05 DB排他SpikeとAWOP-01-05 Test Harnessを再利用する。業務固有のClaim／Lease規則はこのTaskへ移さない。

## Coordinator Review

指定されたSource／Unit／Integration Testの実差分がWrite Scope内であることを確認した。Expected Version条件、Atomic Updateの影響行数、Version加算、成功時`updatedAt`、stale／future／missingの`VERSION_CONFLICT`統一、Invariant時のfail closedを確認した。

AWOP-01-15 Summaryの実行記録に従い、対象Unit 5件は成功したが、同時更新およびstale／future拒否Integration Test 2件は専用loopback `awop_test`未設定のためSkip／未実行である。`npm run typecheck`、`npm run lint`、`npm test`、`npm run db:validate`、`git diff --check`の結果は維持し、新規TestのPackage／tsconfig登録は別のRepository統合Taskへ引き継ぐ。

P1 metadata訂正: Coordinatorは専用loopback `awop_test`でAWOP-01-15のIntegration Test 2件を再実行し、競合・stale／future拒否・無変更のEvidenceを確認した後に、このDB checkboxとTicket statusを再判定する。

P2 metadata更新: Coordinatorは`w3-awop-01-04-db-evidence-rerun-20260827` attempt 2を受け入れ、専用`awop_test`でAWOP-01-15の同時更新・stale／future拒否DB Test 2件がPassし、Fixture Cleanupがcleanであることを確認したため、DB検証checkboxとTicket statusを確定した。

- [AWOP-01-04 DB Evidence Rerun Summary](../../summaries/tickets/01-system-boundary/AWOP-01-04/20260826T174129Z-worker-1.md)

- [AWOP-01-15 Summary](../../summaries/tickets/01-system-boundary/AWOP-01-15/20260822T171719Z-worker-2.md)
