# AWOP-09-24-C6: awop-web PRのCI失敗を修正する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-24
- 所有Repository：awop-web
- 依存：AWOP-09-24-C5（受入済み）

## 目的

利用者指摘のCI失敗を既存PRへ修正し、最終Headの成功確認へつなぐ。製品要件は追加しない。

## Write Scope

- `tests/task-creation-access.test.ts`
- `tests/project-dashboard/`（同じAPI fixture整合のみ）

## 受け入れ条件

- [x] 指定されたPR Head BranchとWorktreeだけを変更し、通常Runtimeと他者差分を保持する
- [x] 実CI失敗と同じ入口を再現して原因を修正し、必要な回帰と型検査・diff checkを成功させる
- [x] 対象修正だけをCommitし、秘密値・ローカル絶対Path・生成物を含めない
- [x] 最終HeadのCI結果はCoordinatorが別途確認し、未実行を成功と言わない

## Coordinator Handoff

対象はPR #25、引渡しWorktree Coordinator指定のローカル引渡し先、元Head Branch delivery/awop-09-24-web-20261001。Host標準Worktreeは読取のみ。ここで修正・検証・Commitし、WorkerはPush・コメント・Mergeを行わない。新Branch・Worktree・stashや他Group差分の整理を行わない。

CI run 36759355930のcheckがtests/task-creation-access.test.tsのProjectDashboardApi fixtureにconfirmManualIntegrationがないためTS2741。srcのみtypecheckが成功してもtests compile gateは別。既存API契約に沿うfixtureを補正し、npm run check相当のCI入口（tests compileと全体testsを含む）を最後まで実行する。製品機能やAPI互換処理を追加しない。

Node24・既存依存を使用する。外部接続や製品要件を広げない。Git metadata・listener・専用DB接続がsandbox拒否なら既存の同範囲escalationを利用して同attempt内で進め、通常実行エラーを外部Blockerにしない。DBはloopback awop_test固有Fixtureだけ。dev DB resetは禁止。Credential・Raw LogをCommit/Reportしない。Coordinatorが取得したCIログはローカル参照だけ、返却は有限原因と検証結果だけとする。

## 完了記録の復元（2026-10-03）

仕様Commit `8bdf7b1ebf35e899513c553c1d7913aa5955b206`（`delivery/awop-09-24-spec-20261001`）に保存されたCoordinator受入記録がmainへ未反映だったため、既存のDONEとACを復元した。attempt01 completed Reportの差分はfixtureへの必須Methodの1行追加のみ。修正Commit `c0b1e9802595faa9c148f186f44a82440c2e304e`、ローカル`npm run check`（Lint・Typecheck・35 Test・Build）とdiff check成功、CI run `36766908019`成功を既存記録で照合した。親の最終Web Head `1daa347` はrun `36768500947`成功。統合Commit `91479b0c1b2869a8173d079706a4c7c914baecce`にも同じ1行修正を確認した。

今回は過去の完了記録と実差分の照合であり、新しい製品修正・外部CI照会・検証再実行は行っていない。完了済みattemptの再割当や再受入は行わず、当時の受入結果を正式記録へ戻した。
