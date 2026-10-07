# AWOP-09-19-C19-R3-W: プロジェクト構成からAI利用量表示を削除

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：1f0c3c3e7cba1075967c46debb9dc1a595dcf162
- Integration target：develop
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：親R3、requirements/09-interface-and-artifacts.md §14.3、利用者のAI利用量不要という明示依頼
- 依存：AWOP-05-10-R75（DONE）

## 目的

プロジェクト構成の開始条件と確認ダイアログから、不要なAI利用量の表示と確認文言を削除する。

## Write Scope

- `src/app/project-maps/project-maps.tsx`
- `tests/project-maps/render.integration.test.ts`
- `tests/project-maps/interaction.integration.test.ts`

## 対象

- [x] 主画面およびStartDialogのAI利用量行、説明文と確認checkboxのAI利用量への言及を削除する。
- [x] 対象Repository、Branch、実行者、読み取り専用と明示的な開始確認の挙動を保持する。

## 受け入れ条件

- [x] 主画面と開始確認に「AI利用量」が表示されない。APIのaiUsage項目と認証・Runner・選択・再取得・開始可否を変更しない。
- [x] 開始確認の説明とcheckboxが残る4項目と整合し、既存のkeyboard/focus、busy/disabled、stale selection防止を保持する。
- [x] 関連render/interaction Test、typecheck、対象lint、git diff --check成功。

## 検証とGate

既存Group WorktreeのHeadは上記Base、clean、R77-WはDONE。他Workerは別Repository。ユーザーが具体的な削除を指示済みなので新たなUI設計・承認の儀式は不要。新規依存・不要な抽象化・全体buildの繰返しは行わない。

通常checkout、API契約、Server、Runner、DB、外部接続、Commit/Push、配布は対象外。CoordinatorがWorkerの実差分と対象Evidenceを確認する。

## Coordinator受入Evidence

attempt-01のReportと実差分3ファイルを照合。Sourceは主画面とDialogの行削除、説明・checkboxの文言修正だけ。API/selection/canStart、focus trap、disabled/busyは変更なし。render/interactionの既存検証を更新し、非表示と明示確認の維持を確認した。Workerの関連20件およびnpm test 64件、typecheck、対象Lint成功。Coordinatorのgit diff --checkも成功。実Browser・通常checkout・Installed Runnerへの反映は未実施。不要なLayer/依存追加なし、旧AI利用量表示の残存なし。
