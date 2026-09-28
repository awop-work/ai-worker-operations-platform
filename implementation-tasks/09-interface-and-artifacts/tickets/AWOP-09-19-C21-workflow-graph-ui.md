# AWOP-09-19-C21: Task Workflow Graph画面

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C12
- 所有Repository：`awop-web`

## Dispatch準備

C12はDONE。Task Detailには状態と構造化進捗があるがWorkflow Graph表示はない。既存Task read projectionで確認できる段階・状態だけを図示し、別APIや状態推測は追加しない。Worker-3 attempt-01（`web`）へDispatch済み。

## 目的

Task Detailで実際のWorkflow段階、現在位置、完了／待機／未開始の関係を見通せるGraph表示を提供する。

## Write Scope

- `src/app/task-workflow-graph/`
- `src/app/projects/[projectId]/tasks/[taskId]/page.tsx`
- `src/app/project-dashboard/project-dashboard.tsx`
- `tests/task-workflow-graph/`

## 対象

- [ ] 既存Task Detailの確定済みWorkflow段階／EvidenceをGraphまたは線形図で表示する
- [ ] 現在位置、完了済み、待機理由、次操作を区別し、Graph説明をScreen Readerへ提供する
- [ ] 対応するStage情報が不足する場合は「表示できるWorkflow情報がありません」と明示する

## 対象外

- [ ] Workflow State Machine、Task Stage、依存関係、受領可否の変更
- [ ] Evidenceのない分岐・Progress Percentageの生成
- [ ] Project外Task情報の表示

## 受け入れ条件

- [x] Graphは既存Task read projectionと一致し、Stageや関係を捏造しない
- [x] Task状態、Waiting／Error、未取得データが明確に区別される
- [x] 390pxとKeyboard／Screen Readerでも順序・状態・次操作を理解できる
- [x] Graph Render／Logic Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [x] 各Task状態のGraph表示とUnavailable表示を確認するTest
- [x] 390pxとKeyboard／Screen Readerの操作を確認する
- [x] Typecheck、Lint、Build、`git diff --check`

## 実装メモ

状態と完了済みStageを先に表示し、工程数だけから割合を計算しない。現在のAPIが分岐Graphを供給しない場合、線形の既存Stage順を正確に表現する。

## Coordinator Review

- attempt-01 Reportと実差分を照合した。変更PathはTicket Write Scope内で、Task Detailへ既存`TaskView`を渡している。API／Workflow State変更はなく、Stage順とEvidence／Waiting情報は既存Read Model由来。
- CoordinatorがGraph Logic／RenderのFocused Test 8件と`git diff --check`を再実行し、すべて成功した。Worker ReportではTypecheck／Lint／Buildも成功。全体`npm test`は並行中のC13 Request Center TSX compile errorで通らなかったが、C21の受入条件にあるFocused Testと必須Gateは通過している。
- Chrome Previewの390×844で通常Taskと待機Taskを実画面確認した。Graph、工程順、状態、待機理由、次の操作、解除条件、手順、Evidenceが表示され、documentの横Overflowはない。Chrome Accessibility TreeでもOrdered Listと工程状態、待機詳細が順に読めることを確認した。Graph自体に操作可能な要素はなく、Tab移動の対象は周囲の実操作だけ。
- 受入条件とTicket固有検証を確認したため、`_accept`可能。

受入済みの未Commit実装6 Pathは、他Ticketの差分をstageせずWeb Group Branch commit `22aa35d`へ実体化した。差分検査は成功。
