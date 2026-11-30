# control-initial-delegation-claim-race-fix-20261104 実行Summary

- Task: control-initial-delegation-claim-race-fix-20261104
- Worker: slot-2
- Attempt: 09217dfb-16d7-4ad7-a6a3-83c1a58ba00b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T10:06:01.033Z

## 実行結果

永続 claim の再送時に version を更新し、最初の claim に対応する SAFE_STOP だけが状態と version の一致を条件に失効できるよう変更した。同一 ID での再送と Runner の失敗報告用失効経路を維持した。要求された全順序のテストが揃っていないため、完了とはしていない。

## 変更Path

- src/control-server/analysis/initial-analysis.ts
- src/control-server/persistence/analysis-binding-repository-snapshot.ts
- src/control-server/persistence/analysis-binding-repository-store.ts
- tests/unit/automatic-initial-analysis.test.ts
- tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts
- tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts
- tests/integration/automatic-initial-analysis.test.ts
- tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/automatic-initial-analysis.test.ts tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts: 成功: 28 件、失敗・skip なし。
- npm run typecheck:control-plane-tests: 最終状態で成功。途中の実行ではテスト引数の暗黙的 any が失敗し、型注釈を追加して修正した。
- git diff --check: 成功。
- 専用 DB integration tests: 既存テストに stale 失効と claim 後の進捗更新を追加した。実 DB の実行は指示どおり最終 grouped verification に保留。

## Findings

- 報告（未検証）: claim と失効は同じ行の条件付き更新で競合するが、Runner への送信と完了記録は別 transaction のままであり、全体が原子的になるわけではない。
- 報告（未検証）: 共有 version は進捗更新などにも使われる。別の更新が先行すると安全側に失効が抑止され得る。進捗 reporter は ACCEPTED 行に対する version 比較更新を行い、Serializable 競合を再試行する。追加した実 DB テストは未実行。
- 報告（未検証）: UNKNOWN や完了記録失敗後の同一 ID 再配送は fake で確認した。一方、自動処理は不確定な委譲を自動再送せず、実運用での再調停主体は未確認。
- 報告（未検証）: 先行試行の完了後に再送側が SAFE_STOP を返す順序を個別に表す fake テストは未追加。DB テストも両順序の実 transaction 競合までは追加できていない。
- 報告（未検証）: 既存差分を保持し、commit、外部接続、実 DB、socket、Runner の実行は行っていない。

## Follow-up

- 先行試行の ACCEPTED 完了後に再送側が SAFE_STOP を返す fake ケースと、実 DB で claim と条件付き失効を両順序で競合させるケースを追加する。
- 最終 grouped verification で専用 DB integration test を実行し、進捗更新と競合・再試行を確認する。
- 不確定な委譲が IN_FLIGHT に残った場合の再調停主体と、共有 version による安全側の失効抑止後の回復方法を確認する。
