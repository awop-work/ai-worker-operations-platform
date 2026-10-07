# AWOP-09-19-C19-R16-C: control-planeの構成閲覧者向け解析進捗

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R16とrequirements 08 13.7 / 09 14.3
- 対応AC：親の担当Repositoryの修正と権限境界
- 依存：AWOP-09-19-C19-R14、AWOP-09-19-C19-R15（DONE）、親の固定progress DTO
- PR Head Branch：delivery/accepted-local-changes-20261007
- 開始Head：0750e9ecaf20cee47e5b9b5369475e85482518b9

## 目的

親の固定read DTOを使って担当PRのMember/Viewer進捗閲覧不備を修正する。

## Write Scope

全Command/Sourceの実CWDはHost Sessionから cd dist/r14-pr-integration したlinked worktree。branch delivery/accepted-local-changes-20261007を最初に確認し、元Session rootで作業しない。親Ticketは共通Contractの正本として読む。ReportはこのGit root相対Path。

- `src/control-server/persistence/project-map-read-model-repository.ts`
- `src/control-server/persistence/project-map-read-model-mapping.ts`
- `src/control-server/persistence/project-map-read-model-reader.ts`
- `src/control-server/persistence/project-dashboard-read-model-map-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-contract.ts`
- `src/app/api/projects/[projectId]/maps/repository-view.ts`
- `tests/project-maps/`
- `tests/integration/project-maps/awop-09-19-c19-map-read.test.ts`
- `dist/r14-pr-integration/` の局所生成物。

## 作業

既存Map read認可/restore generation/transactionを使い、固定progressだけをPROJECT_VIEWのresponseへ接続する。既存R6 progress mapperを再利用し必要最小で共通化してよい。現行/再解析・初回/失敗/期限切れ/Draftを整合させ、Adminのsetup/readStart候補をNonAdminへ出さない。Member/Viewer/DeniedのRoute/Projection Test、選択Repository・異なるProject/Binding/current commit/Map version/Generationの拒否、安全なserializationのTestを追加する。型検査/Test compile/対象Lint/diff check。実DB testはCoordinatorが専用awop_test schemaで行うため、変更Queryの回帰を既存隔離Integrationへ追加し必要なGate/commandをReportに残す。全体check/Critical DBは最新PR CIの担当。

## 受け入れ条件

- [x] 親の固定DTOと閲覧/開始権限分離を満たす最小修正と対応回帰を確認する。
- [x] 必要型検査/compile/対象Test/対象Lint/diff checkが成功し、実CWD/Scope/未確認Gateを正確にReportへ残す。
- [x] 他者差分・旧契約・進捗意味と安全性を維持し、Sourceに秘密値/生ログ/絶対Pathを含めない。

## 対象外

WorkerによるCommit/Push/外部送信、元Session/通常checkoutのSource変更、Ticket/Summary編集、実DB、依存再Install（lock変更/環境不足以外）、署名配布/再起動。成功済み同一Snapshotの全体検証を再実行しない。

## Coordinator受入

正しいPR用linked worktreeの限定7ファイルを確認。PROJECT_VIEWのrepositoryViewへ固定8項目progressを追加、R6 mapperを再利用し最新の整合Bindingを投影する。Admin setup/開始候補は非公開のまま。局所型検査/compile、対象22件全成功、web型検査、対象Lint、diff checkを採用。全体Test型検査/compileの中断は成功に含めず最終Head CIへ引継ぐ。

Coordinatorは専用loopback awop_testに新規owned schemaを作り全Migrationを適用して同一Snapshotの局所compile済みMap Integrationを実行。2件成功、失敗/skip0。Project/Repository/current commit/Root/Map/digest/Generation fence、ALLOWED Binding、FAILED/EXPIREDと越境拒否を確認し、最後にowned schemaだけを削除した。通常の開発/本番Dataは変更していない。最新全体CIとWeb結合、ローカル限定反映は親R16に残す。

## PR反映

Control Plane #136へ0852b3570ab0a290a771f0f7b14768bc16aa40bfをPush済み。一時的なGitHub Internal Server Error後に未反映Headを確認して再Pushし、最新CI起動を確認した。通常/Sessionへ限定反映とPR基準更新、他Source保全は完了。最新CIは親R16の継続Gate。

## 最終CI

0852b3570ab0a290a771f0f7b14768bc16aa40bfのcheckとCritical database gatesはSUCCESS。条件対象外のRequest intake専用/schema matrixはSKIPPEDであり、今回の必須Gateの代替に使っていない。全体型検査/compile/回帰は最終Head CIで確認した。
