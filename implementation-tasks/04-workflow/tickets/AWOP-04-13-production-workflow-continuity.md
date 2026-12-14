# AWOP-04-13: Task作成からDONEまでの通常経路接続

- 状態：DONE
- 優先度：P0
- 見積もり：54人日
- 対応要件：`requirements/04-workflow.md` 7.2〜7.9、`requirements/07-conflict-and-gates.md` 11〜12、`requirements/12-acceptance-scenarios.md` AC-02、AC-03、AC-08、AC-16、AC-19
- 対応AC：AC-02、AC-03、AC-08、AC-16、AC-19
- 依存：なし

## 第1フェーズの終了と引き継ぎ（2026-12-14）

第1フェーズの結合試験を受け入れ、計画見直しと再開の残作業を第2フェーズへ引き継いだため、親チケットを終了した。

[V1](./AWOP-04-13-V1-production-continuity-test.md)で第1フェーズの通常経路を確認した。子25件のうち、第2フェーズへ引き継ぐのは[C5の再承認後の計画見直し](./AWOP-04-13-C5-reapproved-task-plan-handoff.md)と[C2の再開・再試行](./AWOP-04-13-C2-recovery-controller.md)。第2フェーズで依頼者と担当者を分け、同じ停止Taskに新計画を反映してから、条件が揃った場合に限り新しいExecutionを1件作るところまで確認する。

[Rust移行時の確認範囲](../../../research/migrations/rust/compatibility-matrix.md#rust移行の受入結果2026-12-09)を踏まえ、製品版の通し試験、監査保存、マップの増分反映は[第2フェーズの対応先](../../phase-1/PHASE_1.md#第2フェーズへの引き継ぎ)で追跡する。

## 目的

既存のRequest／Task作成、明示受領、Runner実行、Explore受理、Verifier／Evaluator、再計画、Scope再承認、Blocker復旧、Timeout／Retry、Integration Evidence、Baseline反映、DONEを要件に沿った通常経路へ接続し、作成から完了までの一連の動作を検証する。

## 対象

- [ ] 通常起動／公開Routeからの経路を調査し、未接続の実処理を特定する
- [ ] 接続済みの代替実装を保持し、必要なControl Plane／Runner接続を実装する
- [x] 通常Production compositionと実Runner process、専用Local DB、隔離Worktree／local Git remoteによる作成からDONEまでの結合検証を行う

## 対象外

- Backup／S3、運用Alert、Workflow図の接続、公開、Deploy、配布、実Project／開発DBのReset
- GitHubへの書込み、実ユーザーDataの利用、秘密値の表示／送信、承認の自動化
- 既存ローカル変更の破棄、Commit／Push、未決定の製品要件追加

## 受け入れ条件

- [ ] RequestからTask Plan／Task作成、本人の明示受領、Runner実行、結果受入、検証、Integration Evidence、Baseline、DONEが通常経路を通って成功する
- [ ] ExploreはEvidenceとSupervisor受理／次処理決定を満たしてDONEとなり、Git統合を要求しない
- [ ] Evaluator／Verifier失敗はAssigneeのRunner上のSupervisorへ戻り、再計画またはWAITINGを反映する
- [ ] Scope再承認・復旧・Retryは本人／Project境界、最新Version、Lease／Reservation、上限、旧結果・重複拒否を守る
- [x] 外部GitHubや実AIサービスを使わないLocal結合Evidenceと、未実施の実サービス／実画面の受入を明確に区別する

## 子Ticket

| ID | 成果 | 状態 |
| --- | --- | --- |
| AWOP-04-13-C0 | Control Planeの通常経路と最小接続範囲の確定 | DONE |
| AWOP-04-13-R0 | Runnerの通常経路と最小接続範囲の確定 | DONE |
| AWOP-04-13-V0 | 通常経路の作成→DONE検証設計と既存Evidence確認 | DONE |
| AWOP-04-13-X0 | 追加Codexペインによる実行結果の独立Review | DONE |
| AWOP-04-13-X1 | 通常Checkpoint・再承認・初期Map前提の接続Review | DONE |
| AWOP-04-13-P1 | 共有工程Wire契約 | DONE |
| AWOP-04-13-P2 | Task Worktree identityの共有導出 | DONE |
| AWOP-04-13-P3 | Host Checkpoint証拠の最小契約確定 | DONE |
| AWOP-04-13-P4 | Host Checkpoint観測Receiptの共有契約 | DONE |
| AWOP-04-13-P5 | 承認済みPlanのPlanned Impact共有契約整合 | DONE |
| AWOP-04-13-R2 | Host Checkpoint保存と停止Result接続 | DONE |
| AWOP-04-13-R3 | 通常Checkpoint CommandとP1中断結果のHost接続 | DONE |
| AWOP-04-13-C3 | Checkpoint Receiptの正本照合・保存 | DONE |
| AWOP-04-13-C4 | 初期PlanのPlanned Impact・Conflict・Queue接続 | DONE |
| AWOP-04-13-C5 | Requester再承認とAssignee停止Task計画の接続 | DONE |
| AWOP-04-13-C6 | 初期意味提案と同一Baseline Versionの正規保存 | DONE |
| AWOP-04-13-C8 | Finalizer継続情報のJSONB再読込整合 | DONE |
| AWOP-04-13-C9 | Finalizer監査保存による継続停止の解消 | DONE |
| AWOP-04-13-C10 | REVIEWから通常統合確認への接続 | DONE |
| AWOP-04-13-C11 | 監査保存停止後の既存テスト整合 | DONE |
| AWOP-04-13-C7 | Admin割当後の本人受領の整合 | DONE |
| AWOP-04-13-C1 | Control Plane結果から検証・再計画への接続 | DONE |
| AWOP-04-13-C2 | Scope・Blocker・Timeout／RetryのController接続 | DONE |
| AWOP-04-13-R1 | 追加CodexのRunner工程実行と結果配送 | DONE |
| AWOP-04-13-V1 | 作成→DONE通常経路の実結合試験 | DONE |

## Group実行Context

- Canonical Group：AWOP-04-13
- Group Branch：既存の `coordination/initial-analysis-progress-20261006` を継続使用し、既存dirty差分を基準として保護する。Sessionの停止／Branch切替は行わない。
- Integration target：spec／runner／protocolはmain、control-plane／webはdevelop。今回はCommit／Push／Mergeを行わない。
- 最初の3子Ticketは調査文書のみを書き、製品コードの変更Scopeは調査結果からCoordinatorが別の子Ticketへ確定する。
- 調査対象は通常Checkoutの現在の未Commit差分を含む。Session Worktreeとの差異を報告し、古いSourceの成功を現在SourceのEvidenceへ流用しない。

## 検証

- [ ] 既存実装と参照・接続の照合
- [ ] 要件境界のUnit／Production Route Integration／実DB／実Runner process検証
- [ ] 作成→DONEの成功経路とstale／重複／未承認／別本人／Retry上限の否定系
- [ ] 最終Snapshotの差分・型・関連回帰検証と構造Review

## 第一フェーズの確定Scope（利用者指示 2026-10-09）

今回の完了条件はTask作成・本人受領・実工程・独立検証／Evaluator・真正Commit／Push・Remote統合・DONE。Map同期は次フェーズへ送り、baselineMapUpdated=falseを保持する。未同期を成功と記録しない。C2の復旧とC5の再承認とは別の後続処理。監査保存の拡充も引続き次フェーズ。V1の旧Baseline更新ACは今回の完了Gateではない。必要な成功／拒否をRootが確認した後、今回の差分をローカルへ統合して対象RepositoryごとのPRを出す。Main merge／deployは依頼Scopeに含めない。

## Coordinator Phase 1 2026-10-09

[統合後の結果](../../../archive/handoffs/task-workflow-phase1-delivery-20261009.md)に正常DB1pass／0fail／0skip、公開確認HTTP200／DONE、所有schema cleanup、Protocol依存と次フェーズの範囲を記録した。既存ローカル差分を保持して各Repository本体へ反映した。旧全機能ACと進行中attemptの状態を今回の結果へ偽装しない。

## Phase 1からの残要件（2026-10-09）

[残要件の整理](../../../archive/handoffs/task-workflow-phase2-requirements-20261009.md)に、明示延期したMap同期・監査拡充・503分類修正、C2／C5の未完了接続、Plan生成の現在Map入力不足、製品Runner能力の接続・受入不足、通常初期解析と実サービスの未検証を分けて記載した。C2／C5は既存Ticketを再利用し、受入済み子TicketとPhase 1正常DONEを未完了へ戻さない。この整理だけで新規DispatchやTicket状態変更を行わない。
