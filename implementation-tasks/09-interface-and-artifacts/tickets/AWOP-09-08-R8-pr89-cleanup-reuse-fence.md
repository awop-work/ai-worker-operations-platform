# AWOP-09-08-R8: PR #89 cleanup中Artifact ID再利用Fence

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R7
- 依存：AWOP-09-08-R7、B-04 Revision 1
- 対象PR：#89

## 目的

activeなcleanup recoveryが存在するArtifact IDを再利用できないようにし、cleanup retryが後から作られたcommitted bodyを削除する経路を閉じる。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R8/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Artifact共有Ingress、Secret Scanner、Audit Store schema、Quota／暗号化方式、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。Schemaや追加Pathが必要になった場合は実装を広げず、理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-07）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R7受入後のGroup Head `642987054ce0382cb2051ab15016c03e2d61acf4`
- 要件Gate：16.1／16.3とB-04は、保存bodyのlifecycle所有境界と追跡可能な削除失敗を要求する。
- 依存Gate：R7は差分、AC、Unit／専用PostgreSQL Integration、対象Typecheck／Lint、`git diff --check`を確認して`DONE`。
- Review Evidence：PR #89の2026-09-07再レビューで、active cleanup recordを無視した同一Artifact ID再共有後にcleanup retryが新bodyを削除できることをHighとして確認した。
- 競合確認：同じWrite Scopeを変更する`IN_PROGRESS`／`BLOCKED` Ticketはない。R9とR10は本Ticket受入後に逐次実行する。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが受入と最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] `PENDING`／`DELETE_FAILED`などactive cleanup recordがあるArtifact IDのcreateをfail-closedにし、Volume／Metadataへ書き込まない
- [x] cleanup retryがVolumeを削除する直前にcommitted Artifact Metadataの不存在をdurableに確認する
- [x] createとcleanup retryの競合をProject／Artifact単位で安全に直列化し、確認後の再共有による削除を許可しない
- [x] Project境界と通常のcleanup成功／失敗の既存挙動を維持する

## 対象外

- cleanup失敗時のVolume read不能処理（R9）
- body write前のdurable staging ownership作成（R10）
- B-04のQuota、保持日数、暗号化方式、Audit schemaの変更

## 受け入れ条件

- [x] active cleanup recordがある同一Artifact IDの再共有は拒否され、新しいVolume bodyやcommitted Metadataを作らない
- [x] cleanup retryはcommitted Artifact Metadataを検出した場合にbodyを削除せず、安全なdurable stateへ留める
- [x] `compensation failure -> same artifactId re-share -> cleanup retry`で新しいbodyが残り、`ATTACHED` Metadataと不整合にならない
- [x] 同一Project内の競合とProject越境の否定系を確認する
- [x] 対象Unit／専用PostgreSQL Integration、Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] cleanup active fence、retry直前Metadata再照合、同一ID再共有Regression
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

active cleanup ownershipとcommitted Artifact Metadataの両方を安全に扱い、Volume I/O確認後の競合窓を残さない最小のFenceを選ぶ。cleanup retryが新bodyを正当なcommitted Artifactとして扱う設計は追加しない。

2026-09-07、Worker attempt 1〜2のReport／Summaryと実差分を確認した。active cleanup fence、retry直前のcommitted Metadata再照合、Project境界のUnit／Integration回帰、R6 fault回帰を確認した。専用PostgreSQL Integration 12件（R6既存fault testおよびR8追加2件を含む）、Unit 18件、`npm run typecheck:spikes`、対象PathのESLint、`git diff --check`が成功し、Write Scope外の変更がないためCoordinatorが受入可能と判定した。
