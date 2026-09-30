# AWOP-09-24-C6: awop-web PRのCI失敗を修正する

- 状態：IN_PROGRESS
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

- [ ] 指定されたPR Head BranchとWorktreeだけを変更し、通常Runtimeと他者差分を保持する
- [ ] 実CI失敗と同じ入口を再現して原因を修正し、必要な回帰と型検査・diff checkを成功させる
- [ ] 対象修正だけをCommitし、秘密値・ローカル絶対Path・生成物を含めない
- [ ] 最終HeadのCI結果はCoordinatorが別途確認し、未実行を成功と言わない

## Coordinator Handoff

対象はPR #25、引渡しWorktree Coordinator指定のローカル引渡し先、元Head Branch delivery/awop-09-24-web-20261001。Host標準Worktreeは読取のみ。ここで修正・検証・Commitし、WorkerはPush・コメント・Mergeを行わない。新Branch・Worktree・stashや他Group差分の整理を行わない。

CI run 36759355930のcheckがtests/task-creation-access.test.tsのProjectDashboardApi fixtureにconfirmManualIntegrationがないためTS2741。srcのみtypecheckが成功してもtests compile gateは別。既存API契約に沿うfixtureを補正し、npm run check相当のCI入口（tests compileと全体testsを含む）を最後まで実行する。製品機能やAPI互換処理を追加しない。

Node24・既存依存を使用する。外部接続や製品要件を広げない。Git metadata・listener・専用DB接続がsandbox拒否なら既存の同範囲escalationを利用して同attempt内で進め、通常実行エラーを外部Blockerにしない。DBはloopback awop_test固有Fixtureだけ。dev DB resetは禁止。Credential・Raw LogをCommit/Reportしない。Coordinatorが取得したCIログはローカル参照だけ、返却は有限原因と検証結果だけとする。
