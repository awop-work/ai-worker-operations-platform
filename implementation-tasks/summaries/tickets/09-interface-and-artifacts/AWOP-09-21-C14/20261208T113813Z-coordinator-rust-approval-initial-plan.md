# AWOP-09-21-C14 承認から初回計画の保存まで

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v16`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:38:13Z

## 実行結果

WebでTask Contractを承認し、同じ承認を再送しても承認レコードが1件であることを確認した。Runnerはその承認で作られた命令を取得し、命令に対応する初回計画を返した。別Projectがキューの最後の枠を確定した場合は計画を部分保存せず、その予約を取り消した場合はPlan・Group・Taskが各1件保存された。同じ結果を再送しても件数は変わらなかった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- `authenticated_initial_plan_last_slot_wait` を専用PostgreSQLで実行し、2条件を含む1試験が成功。失敗・スキップ0件。
- 初回実行では計画保存用の旧fixtureが正式な承認を通らなかった。受入条件、検証項目、契約とスコープのダイジェストを正式な保存形式に揃え、対象試験だけを再実行した。
- RustフォーマットとPR #183のマージツリー `ce546746` へのパッチ適用検査が成功。

## Findings

- 旧C14の承認再送、承認命令の取得、計画の一度だけの保存に対応する。旧試験が直接挿入していた承認・命令を公開HTTPから作る。 [先行レビュー](../../../2026-12/08/20261208T113136Z-review-g2-initial-approval-to-plan-current-slot-1-attempt-01.md)

## Follow-up

- 統合候補の必須CIで新しい試験が実行されることを確認する。
