# AWOP-05-10-R74-M: 専用intake CIを手動実行だけにする

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- Base commit：a3d8da5e61ae525972aec79e6860170edff57a17
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.1人日
- 対応要件：ユーザー選択「常設ジョブから外し、必要時に手動実行する」
- 依存：R74-DB DONE、check/Critical DB SUCCESS、Worker IDLE

## 目的

Request intake dedicated schema gateを毎PRの自動実行から外す。既存Control Plane CIのworkflow_dispatch時だけ実行する最小変更とする。ユーザーがこの設計を選択済み。

## Write Scope

- `.github/workflows/ci.yml`
- `docs/validation/pr-integration-handoff.md`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] request_intake_database_gateはworkflow_dispatch時だけ実行する。pull_requestとscheduleではskipする。既存manual入口を使い、専用Workflowや入力項目は追加しない。
- [x] 通常check・Critical DB Gate・既存DB matrixの条件と全テスト、Runner immutable commit、read-only権限とSecret名、専用schema bootstrapを維持する。今回の局所DB成功・最終Head Critical成功Evidenceを保持する。
- [x] Workflow構文とevent条件を既存ツールで局所検証、diff check成功。不要なテストファイル・依存・全体build/DB再実行を追加しない。手動実行時のAWOP_RUNNER_DEPLOY_KEY前提をhandoffに記載する。
- [x] Coordinatorが実差分と条件を確認し、既存PR #132へ反映して最終Headの通常CI成功と専用intake skipを確認する。未設定の外部Secretを迂回しない。

## 現在のEvidenceと対象外

Run37303356128 Head a3d8da5の通常check・Critical DB SUCCESS。Demo dedicated DB1/1、fail0/skip0、Setup unit18成功、manifest158一致。専用intakeはRunner取得でRepository not found。Secret設定先確認待ちだが、本Ticketのevent条件修正を妨げない。今回のintake local DB31成功はR74-CIで確認済み。実AI、開発DB、通常Checkout、Credential操作、GitHub、Stage/Commit/PushをWorkerは実行しない。

## Coordinator検証

attempt1回収、実差分はworkflowのmanual event条件1行とhandoffのみ。YAML parseと既存Headとの構造比較でそれ以外のjob全設定一致。manifest158件一致、diff check成功。Commit `f8f4441d`を既存PR #132へPush。最終Headのcheck/skip確認待ち。

最終Head `f8f4441d67d967c23b8291bd92815ed7df3ca572`、Run37306905617で通常check SUCCESS、Request intake dedicated schema gate SKIPPEDを確認。Critical DBの再実行は進行中、製品/test Sourceは88成功のa3d8da5から不変。
