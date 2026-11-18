# request-plan-replay-fix-review-20261031 実行Summary

- Task: request-plan-replay-fix-review-20261031
- Worker: slot-1
- Attempt: aca9c5f2-4d71-4944-91e9-99885c41a152
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T14:34:38.351Z

## 実行結果

修正前スナップショットとの差分を読み取り専用でレビューし、再送時のID照合と競合時のエラーについて2件の指摘を確認しました。

## 変更Path

- なし

## 検証

- 対象3ファイルのSHA-256確認と修正前スナップショットとの差分確認: 指定ハッシュはすべて一致。差分を確認済み。
- テスト実行: タスク契約に従い未実行。DB・外部サービスにも接続していません。

## Findings

- 報告（未検証）: [P2] src/control-server/persistence/task-plan-repository.ts:261 — IDを省略したTaskの保存済みIDが現在の派生IDと異なる場合、同じ内容・依存関係の再送も拒否されます。修正前のサービスはID省略Taskを内容で照合しており、tests/unit/awop-09-21-c2-request-plan-control.test.ts:687-730もその動作を明示しています。しかし新しいDB照合は派生IDの完全一致を要求します。同テストは新メソッドを常にtrueでスタブするため、この差を検出できません。保存済みTaskとの対応を一貫して決めてから依存関係を比較し、実DBで省略IDの再送を検証する必要があります。
- 報告（未検証）: [P2] src/control-server/request/request-plan-control.ts:1892 — 競合する2件の作成で、先行作成と後続入力の依存グラフが異なる場合、再読込後の照合はfalseになりますが、サービスのCONFLICTではなく元のcreateエラーを再送出します。同じ変更グラフでも既存Planを最初のreadで見つけた場合は1864行または1879行のサービスCONFLICTとなり、競合のタイミングによって観測されるエラーが変わります。作成競合とその他の障害を区別したうえで、不一致を同じ競合結果に揃え、並行作成の統合テストで確認してください。

## Follow-up

- 実DBテストでは同一・変更グラフの並行作成、失敗時のロールバック、Project／Request／Contract境界を確認してください。今回の追加統合ケースは順次再送と行数を確認していますが、並行・失敗経路を検証していません。
- 新しいクラスや複雑なguard chainは確認していません。追加された処理を別ファイルへ移す必要性や、差分によって不要になった旧コードは確認範囲では特定していません。
