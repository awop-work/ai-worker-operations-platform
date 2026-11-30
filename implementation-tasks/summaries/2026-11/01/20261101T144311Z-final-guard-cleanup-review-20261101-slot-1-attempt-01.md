# final-guard-cleanup-review-20261101 実行Summary

- Task: final-guard-cleanup-review-20261101
- Worker: slot-1
- Attempt: 10fee01f-aed5-4e53-8e34-4417b7d7d1c5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T14:43:11.977Z

## 実行結果

指定された2スナップショットの8実装ファイルと7テストファイルを照合しました。差分による具体的な挙動の退行は確認できませんでした。一方、独立したidentity条件の整理漏れと、DashboardおよびWorker launchのテスト不足があります。

## 変更Path

- なし

## 検証

- 指定2マニフェストのSHA-256と対象15ファイルの各SHA-256を照合: 両マニフェストは指定された先頭ハッシュ4aa47b3c2f75および5ddadf63093bに一致。両スナップショットの対象ファイルはすべて各マニフェストと一致。
- 対象ファイルのスナップショット間差分と指定テストを静的に確認: テストは依頼どおり実行していません。指定範囲外のテストやCI実行結果は確認していません。

## Findings

- 報告（未検証）: 現行スナップショット（manifest 5ddadf63093b）の src/control-server/persistence/runner-finalizer-command-queue.ts:290-309: sameCommandIdentity はProject、Operation、Repository、Task、Execution、Snapshot、Generation、Digestの独立した一致条件を一つのAND列に残しています。enqueueの再送判定（同:476-495）で一つでも抜けると別内容を重複として扱うリスクがあり、今回の明示的な整理対象です。短絡評価順と、その後のcontinuation照合・修復の実行条件を維持したまま各条件を明示することを提案します。
- 報告（未検証）: 現行スナップショットの src/control-server/persistence/project-dashboard-read-model-reader.ts:945: Repository Runnerの選択にProject ID、Repository ID、binding status、Runner ID、Runner statusの独立条件が一つのfilter式に残っています。どの範囲と状態を要求するか追いにくく、条件追加時の見落としにつながります。各条件を順序を保って明示することを提案します。同:930のソート条件はタイブレーク、:889のlengthと要素参照は型・境界の絞り込みであり、機械的な分割対象とは判断していません。
- 報告（未検証）: 現行スナップショットの tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:505-713,743-760: 追加テストはrouteのDENIED結果を検証しますが、今回変更されたread modelのassignee membership、dependency、bindingなどのidentity不一致を通りません。既存のread modelケースは正常なmembershipを使用しています。少なくとも外部Projectまたは別ユーザーのmembershipを返すケースで、Dashboardが不正な表示を返さずfail closedすることをread model境界で確認するのが有効です。
- 報告（未検証）: 現行スナップショットの tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:160-188,215-243,363-372: 新しいテストはgetter順とproposalの先頭identity不一致を確認しますが、変更されたlaunchのclaimまたはleaseのreleasedAt不整合について、実際のlaunch入口からLease取得・process起動が行われないことを確認していません。片方の状態だけを不正にしたケースを既存の副作用確認へ追加すれば、受領済み資源の不正な再利用を検出できます。
- 報告（未検証）: Finalizerについては、現行の tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1924-1950,1951-1992,2052-2117 がSessionの短絡順、再送、Generation優先を対象にしています。指定範囲内では、追加の必須テスト不足を具体的に確認できませんでした。
- 報告（未検証）: 観察した差分では、guardの短絡順、FinalizerのGeneration再読込と失敗優先順位、WorkerのGeneration先読み、処理・transaction境界は維持されています。これは静的比較の結果であり、実行による同値性の証明ではありません。変更によって役割を失った旧経路や、新たに独立した責務を増やすファイル分割の必要性は、確認範囲では見つかりませんでした。

## Follow-up

- identity条件の整理とテスト追加を行う場合は、短絡時のgetter評価順、Finalizerの再送・continuation処理、および拒否時に副作用がないことを維持して確認してください。
