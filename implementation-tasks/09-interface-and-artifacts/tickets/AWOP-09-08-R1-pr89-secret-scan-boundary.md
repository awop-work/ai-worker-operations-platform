# AWOP-09-08-R1: PR #89 Artifact共有のSecret scan信頼境界

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PR #89レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-C1
- 依存：AWOP-05-05、AWOP-09-08-C1
- 対象PR：#89

## 目的

Artifact選択callerが`scanStatus: PASSED`を自己申告してSecret検査を迂回できないようにする。Local Runnerの共有境界が送信直前のexact body／metadataを必須Scanner Portへ渡し、検査対象のdigestへ結合された成功だけでControl Server送信を許可する。

## Write Scope

- `src/local-runner/artifact-preview-share.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-secret-scan-boundary.test.ts`（新規）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Control Server、Artifact Repository、Prisma Schema／Migration、Scanner実装、Queue、隔離Store、伏字／再送UI、AWOP-09-09 Ticket、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。AWOP-09-09-C0が実Scanner／隔離を実装するまで、Scanner Port未接続はfail-closedにする。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：PR #89 Head `47579b9f023a91236138c1e6009ad2e1ab25cae3`
- 要件確認：節16.3は自動Artifactと手動添付の各項目を送信直前に検査し、検出／検査不能時はLocal Runnerへ隔離して送信しないことを要求する。
- Scope境界：実Scanner、隔離、伏字、Queue、再送はAWOP-09-09が所有する。本TicketはC1の自己申告入力を除去し、exact dataを必須Portへ接続する信頼境界だけを所有する。
- 競合確認：R2の製品Write ScopeはControl Server／Prisma、R1はLocal Runnerで重複しない。R3はR2受入後に開始する。
- 外部操作：GitHub PR #89のレビュー確認と修正Headのpushは利用者が明示的に依頼済み。Workerは外部操作せず、Coordinatorが最終Snapshot確認後にpushする。

## 対象

- [x] `ArtifactPreviewSelectionInput`からcaller指定の`scanStatus`を除去する
- [x] 共有確定時のexact bodyと送信Metadataを必須Scanner Portへ渡す
- [x] Scanner成功をbody／metadata digestへ結合し、対象変更後の旧結果を再利用しない
- [x] 未検査、検出、検査失敗、digest不一致、Port未接続ではTransportを呼ばない
- [x] 検査器本体と隔離／伏字／QueueはAWOP-09-09へ残し、未実装を`PASSED`で代用しない

## 受け入れ条件

- [x] callerが入力へ`scanStatus`を追加しても未知fieldとして拒否され、共有成功を自己申告できない
- [x] Local Runner境界が送信直前にexact body／metadataをScanner Portへ渡し、同じ内容の成功だけをTransportへ送る
- [x] bodyまたは送信Metadata変更後の旧scan結果は拒否される
- [x] Scannerの検出／失敗／例外／不正応答／未接続ではControl Server送信が0回である
- [x] 明示confirmation前の未送信と、確認後の正常共有を維持する
- [x] 対象Unit／Integration、Runner／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-secret-scan-boundary.test.ts`
- [x] 自己申告、本文変更後receipt再利用、Scanner異常の否定Test
- [x] `npm run typecheck:runner`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

Scanner Portは選択callerとは別の信頼境界とし、検査対象の本文、種別、media type、Project／Task identity、content digestを受け取る。成功応答は同じ入力のdigestに結合し、単独の文字列`PASSED`を再利用可能な証明にしない。Scanner実装や隔離の永続化を本Ticketへ先取りしない。
