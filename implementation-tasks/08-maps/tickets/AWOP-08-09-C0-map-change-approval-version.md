# AWOP-08-09-C0: Map Change ApprovalとVersion競合

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.5、13.9
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-09
- 依存：AWOP-08-07、AWOP-08-08、AWOP-07-07

## 目的

自動適用できないChange SetをEvidence付きApprovalへ送り、最新Map Version／Remote Commit確認後だけ適用する。

## 対象

- [ ] Approval対象、理由、Evidenceを保存する
- [ ] Task Assigneeを最初の承認者にする
- [ ] Requester／Project Adminへの再エスカレーションを扱う
- [ ] 承認／却下／差し戻し後の更新を接続する
- [ ] stale Change Setを拒否し再計算要求を作る

## 受け入れ条件

- [ ] 通常一致更新にApprovalを作らない
- [ ] EvidenceなしでBaselineへ適用しない
- [ ] 承認後も最新Map VersionとRemote Commitを確認する

## 検証

- [ ] Approval条件／Version競合Test

## Write Scope

- `src/control-server/analysis/map-change-approval.ts`（既存Map Change Set、Evidence、Human Gate／Task Assigneeを入力に、通常一致更新とApproval対象を分類し、承認前のEvidence不足、最新Map Version／Remote Commit不一致、stale Change Setを拒否または再計算要求へ送る副作用のない適用ゲート）
- 既存の`change-set-draft-ingress`、Map Change Set Draft Repository、Map／Evidence／Human Gate Contractは、上記の境界を既存Portだけで構成できない場合に限り局所接続する。Schema／Migrationは追加しない。
- `tests/unit/awop-08-09-c0-map-change-approval.test.ts`（通常一致、未確定Node／統合／分割、Evidence不足、Version／Remote不一致、承認者分類を確認する最小Unit Test）
- `tests/integration/awop-08-09-c0-map-change-approval-version.test.ts`（既存専用`awop_test` FixtureでChange Setの保存、Version競合、履歴・再提出を確認する最小DB Integration Test）
- `implementation-tasks/summaries/AWOP-08-09-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存Map Schema／Migration、Map Node Identity／lifecycle、Map Change SetのBaseline適用、初期解析／Task Impact／増分解析、Demo Repository fixture、API／UI、既存の無関係なTest、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C0はApproval対象・Evidence・最新Version／Remote Commitの適用ゲートと既存永続化Portの接続に限定し、Demo領域内E2EとBaseline更新結果のDONE判定はC1へ渡す。機能保証に不要な全体回帰Testや重複Fixtureは作成しない。

## Coordinator開始ゲート（2026-09-15）

- AWOP-08-07、AWOP-08-08、AWOP-07-07は正式Ticket上`DONE`として受入済み。AWOP-08-08のPR #35は`coordination/awop-08-07-pr-20260915`上にStackしたOPEN PRだが、次Ticketの開始を妨げる未解決依存とは扱わず、共有Runtimeの同一Snapshotで作業する。
- 既存のMap Change Set Draft、Map Version、Evidence、Human Gate／Task Assignee Contractを再利用する。通常のGit差分・検証記録・Verified Impactが一致する更新にはApprovalを作らず、Node同一性・統合・分割未確定、Evidence不足、Version／Remote Commit不一致だけをApproval／再計算境界へ送る。
- 最初の承認者はTask Assigneeとし、要件変更はRequester、他Task／Project全体影響はProject Adminへエスカレーションする。承認後のBaseline実更新とDemo領域内E2EはC1へ渡す。
- 必須の専用`awop_test` DB Integration EvidenceはCoordinatorが受入時に確認する。既存Schemaで検証できない場合にSchema／Migrationを拡張せず、Ticketを未完了として記録する。機能保証に不要な追加Testは作成しない。
