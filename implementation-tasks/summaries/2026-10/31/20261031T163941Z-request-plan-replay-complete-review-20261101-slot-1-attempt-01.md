# request-plan-replay-complete-review-20261101 実行Summary

- Task: request-plan-replay-complete-review-20261101
- Worker: slot-1
- Attempt: a4382aae-eb53-49ea-b452-201e1abf470e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T16:39:41.718Z

## 実行結果

読み取り専用レビューで、グラフ照合の一対一対応に関する欠陥と、Runner結果の並行作成テストにおける検証不足を確認した。指定された5ファイルのSHAは一致した。テストは指示どおり実行していない。

## 変更Path

- なし

## 検証

- 指定ファイルのSHA-256照合と修正前スナップショットとの差分確認: 指定された5ファイルのSHAは一致。サービス、リポジトリ、storage、変更されたテストを静的に確認した。
- テスト実行: タスクの制約により未実行。

## Findings

- 報告（未検証）: [P1] 生成IDと明示IDが衝突すると、異なるTaskを同一Taskへ対応付けてREPLAYを返せる。src/control-server/persistence/task-plan-repository-storage.ts:867 と src/control-server/request/request-plan-control.ts:891 は、mappingが入力Task IDをキーとしているため、同じIDの2件目を既に処理済みとして飛ばす。例えば既存Planに属性の異なるTask A・Bがあり、再送でAの明示IDにBの位置から生成されるIDを指定し、BのIDを省略すると、両入力のIDが一致する。依存がともに空なら、planMatchesProposalは属性でA・Bを別々に見つける一方、グラフ照合は両方をAとして検査できる。通常の非workflow再送では誤ってREPLAYになる。対応付け前に正規化後のTask IDの重複を拒否し、mappingが全Taskを一対一に覆うことを検証する必要がある。ID衝突と属性の異なるTaskを使った回帰ケースが必要。
- 報告（未検証）: [P2] Runner結果の同一グラフ並行作成テストは、2件の実際のPlan admissionの競合を保証しない。tests/integration/request-intake-conversation.test.ts:615 は同じresultIdの同じdeliveryを2回送るため、結果重複処理で片方がPlan admission前に終わり得る。また、同ファイル:595の異なるグラフのケースは並行起動するが、両者が作成直前に到達したことを同期していない。したがって最終件数が正しくても、競合時の原子性や部分書き込み防止を必ず検出できない。実際のRunner結果経路で、異なる受理試行が作成境界に到達するよう同期し、勝者・敗者とPlan、Task、依存、Queue、結果receiptの状態を確認する必要がある。

## Follow-up

- ID衝突を拒否した上で、ローカル照合と永続照合の両方に一対一対応の回帰ケースを追加する。
- Runner結果経路の並行admissionを決定的に競合させ、ロールバックと重複書き込み防止を専用Test DBで検証する。
