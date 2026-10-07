# AWOP-09-19-C19-R16-W: webの構成閲覧者向け解析進捗

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R16とrequirements 08 13.7 / 09 14.3
- 対応AC：親の担当Repositoryの修正と権限境界
- 依存：AWOP-09-19-C19-R14、AWOP-09-19-C19-R15（DONE）、親の固定progress DTO
- PR Head Branch：delivery/accepted-local-changes-20261007
- 開始Head：02de2f73f0fe75b74cecccfbaa139a9bc41078b7

## 目的

親の固定read DTOを使って担当PRのMember/Viewer進捗閲覧不備を修正する。

## Write Scope

全Command/Sourceの実CWDはHost Sessionから cd dist/r14-pr-integration したlinked worktree。branch delivery/accepted-local-changes-20261007を最初に確認し、元Session rootで作業しない。親Ticketは共通Contractの正本として読む。ReportはこのGit root相対Path。

- `src/app/project-maps/project-maps-api.ts`
- `src/app/project-maps/project-maps-logic.ts`
- `src/app/project-maps/project-maps.tsx`
- `src/app/project-maps/project-maps.module.css`
- `tests/project-maps/`
- `dist/r14-pr-integration/` の局所生成物。

## 作業

固定repositoryView.progressを安全にparseし、Member/Viewerの表示とpollへ接続する。Admin専用useAnalysisOptions/本人Runner AvailabilityをNonAdminに許可する修正は禁止。既存進捗UIを共有し、選択中/進行中だけ5秒、60秒stale、selection generation fence、modal dismiss、Draft一度取得と編集内容保全を維持する。Memberの既存提出権限は変えず、Viewerはmutationなし、NonAdmin start/confirm禁止を維持する。Member/Viewerの実API/interaction/render/logic Testで段階・時刻/stale、5秒読取、未選択非poll、切替後古い応答拒否、Admin options/own Runner情報の非取得とmutation非送信を検証する。必要typecheck/compile/対象Lint/Test/diff check。全体Web CIは最新Head担当。

## 受け入れ条件

- [x] 親の固定DTOと閲覧/開始権限分離を満たす最小修正と対応回帰を確認する。
- [x] 必要型検査/compile/対象Test/対象Lint/diff checkが成功し、実CWD/Scope/未確認Gateを正確にReportへ残す。
- [x] 他者差分・旧契約・進捗意味と安全性を維持し、Sourceに秘密値/生ログ/絶対Pathを含めない。

## 対象外

WorkerによるCommit/Push/外部送信、元Session/通常checkoutのSource変更、Ticket/Summary編集、実DB、依存再Install（lock変更/環境不足以外）、署名配布/再起動。成功済み同一Snapshotの全体検証を再実行しない。

## Coordinator受入

正しいPR用linked worktreeの限定8ファイルを確認。repositoryView.progressを既存安全Parserで読み、旧DTO欠落はnull扱い。NonAdminのAdmin options/本人Runner候補を取得せず、map専用getMapで選択中の進行Bindingのみ5秒pollする。Project/selection generation fence、dismiss、最後の確定進捗と60秒stale、terminal停止、Draft一度取得と編集内容保全を確認。7件の旧実装失敗と修正後成功、対象95件成功・失敗/skip0、Test compile、typecheck、対象Lint、diff checkを採用。開始/確定/Viewer mutationを追加しない。Cの固定DTOとの結合、最新全体CI、ローカル反映は親R16に残す。

## PR反映

Web #41へ544e00fをPush済み。最新CI、Cとの結合とローカル基準反映は親R16の継続Gate。

## 最終検証状況

544e00fb234328ea9bb8a4deccbcb6a675408ffbのWeb CIはSUCCESS。通常/Sessionへの限定反映・PR基準更新と他Source保全完了。Cの実serializerからWの実parserへ6進捗状態のDTOを直接渡し、同一固定契約で全件成功した。
