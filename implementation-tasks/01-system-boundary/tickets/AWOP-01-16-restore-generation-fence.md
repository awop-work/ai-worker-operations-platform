# AWOP-01-16: Restore Generation Fence

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-01-04
- 依存：AWOP-01-14、AWOP-01-02のGeneration契約

## 目的

現在のRestore Generationと一致する書込みだけを受理し、古い世代からのCommand、Result、Event、Artifact更新を永続化前に拒否する。

## 対象

- [x] Transaction内で現在Generationを取得し、入力Generationと比較する
- [x] 古い、未来、または精度を失うGenerationを副作用なしに拒否する
- [x] Command、Result、Event、Artifactの書込み境界へ同じFence結果を返す
- [x] DBの`BigInt`と共有Envelopeの安全な整数境界を検証する

## Write Scope

- `src/control-server/persistence/generation-fence.ts`
- `tests/unit/generation-fence.test.ts`
- `tests/integration/awop-01-04-generation-fence.test.ts`

Schema、Migration、共有Contract、Backup／Restore処理の変更が必要な場合は実装せずCoordinatorへ返す。

## 対象外

- Backup取得、Restore実行、Runner再接続、Credential失効
- 新しいGeneration列やIndexのSchema／Migration
- 業務状態遷移、横断E2E、Release Runbook

## 受け入れ条件

- [x] Current Generationだけを受理する
- [x] 古い／未来Generationの書込みを副作用なしに拒否する
- [x] Command、Result、Event、Artifactで同じ拒否規則を使用する
- [x] Generation境界で丸め、オーバーフロー、Secret漏えいがない

## 検証

- [x] Unit Test
- [x] Current／stale／future GenerationのDB否定Test
- [x] `BigInt`境界とTransaction内の一意性確認

## 実装メモ

復元操作そのものはAWOP-10-04／10-05へ残し、このTaskでは永続化前のGeneration Fenceだけを実装する。

## Coordinator Review

`w3-awop-01-16-generation-fence-verify-20260824`の読み取り専用検証、保持された実装差分、既存Schema／Migration、Task Summaryを照合して受け入れた。Transaction内のCurrent Generation照合、stale／future／不正値の副作用前拒否、`BigInt`とsafe integer境界、4種の書込みで共通利用できるFence、固定Errorを確認した。

Coordinator側でも対象strict TypeScript compile、Unit Test 6件、対象Lint、全体typecheck、`npm run db:validate`、`git diff --check`の成功を確認した。専用loopback `awop_test`が未設定のためDB Integration Test 1件は安全条件でSkipしたが、Taskで許容された未検証範囲として記録されており、SchemaのCurrent Generation Partial Unique IndexとGeneration 0 seedは実差分で確認済みである。

P1 metadata訂正: AWOP-01-16 Summaryと上記Reviewのとおり、DB Integration Test 1件は現行Headで未実行／Skipである。Coordinatorは専用loopback `awop_test`で再実行し、Current／stale／future判定とCleanupのEvidenceを確認した後に、このDB checkboxとTicket statusを再判定する。

P2 metadata更新: Coordinatorは`w3-awop-01-04-db-evidence-rerun-20260827` attempt 2を受け入れ、専用`awop_test`でAWOP-01-16のCurrent／stale／future判定DB Test 1件がPassし、Fixture Cleanupがcleanであることを確認したため、DB検証checkboxとTicket statusを確定した。

- [AWOP-01-04 DB Evidence Rerun Summary](../../summaries/tickets/01-system-boundary/AWOP-01-04/20260826T174129Z-worker-1.md)
