# request-plan-replay-regression-review-20261101 実行Summary

- Task: request-plan-replay-regression-review-20261101
- Worker: slot-2
- Attempt: 1db279ff-3751-41c4-a15b-97634eadea80
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:37:47.231Z

## 実行結果

指定された修正前スナップショットと現行実装を照合し、本番トランザクション経路で再送と競合の扱いが修正対象から外れている問題を確認した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository.ts: 両ファイルとも指定されたSHA-256と一致。
- 修正前スナップショットと対象ファイルの読み取り専用差分確認: サービス、Repository、契約、永続化処理、変更されたunit・integrationテストを照合。テストは契約に従い未実行。

## Findings

- 報告（未検証）: [P1] 本番Runner結果のトランザクション経路では修正された再送判定が使われない。src/control-server/request/request-plan-control.ts:2660 は restoreGeneration と transaction を渡すため、同ファイル:1870、1884、1911 のローカル照合、Repository照合、競合後の再読込をすべて迂回し、:1908 は rejectExisting=false で作成を呼ぶ。結果として、既存の省略ID Taskの永続IDが現在の導出IDと異なる場合、src/control-server/persistence/task-plan-repository-storage.ts:923 で同一グラフでも競合になる。また同時作成でグラフが異なる場合、storage.ts:974 の競合は TASK_PLAN_REPOSITORY_VERSION_CONFLICT のまま伝播し、REQUEST_PLAN_CONTROL_CONFLICT にならない。同一グラフが既存でも storage.ts:997 から既存Planが返る一方、サービスは request-plan-control.ts:1931 で CREATED と報告する。認可・admissionと同じトランザクション内で、既存Planの内容とグラフを一貫して判定し、再送結果と競合コードを返す必要がある。
- 報告（未検証）: [P2] 追加された実DBテストは本番トランザクション経路を検証していない。tests/integration/awop-09-21-c2/request-plan-control.test.ts:487 の planRequest に restoreGeneration はなく、:516 などは createInitialTaskPlan を直接呼ぶため、上記の本番経路を通らない。Runner結果の適用入口から、同一・変更グラフ、異なる永続IDの省略Task、並行競合を検証し、結果コードとDBの重複書き込みがないことを確認する必要がある。

## Follow-up

- 修正後、実DBを使う本番結果適用経路のテストを含めて検証する。
- 重複内容の省略ID Taskについて、導出ID優先、旧IDへの一意なフォールバック、曖昧な対応の拒否を、それぞれ変更グラフと一対一対応を含めて実DBで検証する。現行の追加integrationケースは導出IDが一致する重複ケースと単一候補の旧IDケースを扱うが、曖昧な旧IDケースは確認できない。
