# R2-W12 レビュー対応の実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-22T10:25:20Z

## 実行結果

[実装時の記録](./20261222T084750Z-R2-W12-coordinator-attempt-01.md)に続き、7件のPRのレビューを確認した。Workflow #15の1件、Control Plane #212の2件と、仕様 #300で指摘された復旧手順を修正した。回帰試験と机上確認の結果から、17-10-C15、17-19-C9、17-20-C7の完了を再確認した。

## 変更Path

- Workflow #15（`a16a72e3e654`）の `src/workflow_evaluation.rs` と `tests/support/investigation.rs`
- Control Plane #212（`764c3b5adec0`）の `crates/awop-control-plane/` 配下の `src/platform_issues.rs`、`src/platform_issues/`、`tests/platform_improvements.rs`、`tests/platform_issues/mod.rs`
- 仕様 #300の[復元手順](../../../../operations/backup/control-plane-recovery.md)、[切り戻し判断](../../../../operations/recovery/rollback-recovery-decision.md)、上記チケットの確認結果と作業記録

## 検証

- [Workflowの再評価](../../tickets/17-phase-2/AWOP-17-10-C15-observation/20261222T094502Z-slot-1-attempt-01.md)では、旧版で要約の言い換えだけで生じた再評価予約1件が、修正後の隔離DBでは0件となり待機した。承認済みの検査で保存状態の比較結果を得た場合は再評価、実際に不合格になった場合は再計画に進み、修正回数は1のままだった。単体122件、ClippyとCIが成功した。
- [Control Planeの初回修正](../../tickets/17-phase-2/AWOP-17-19-C9-reconcile/20261222T095421Z-slot-2-attempt-01.md)を基に、収集待ちと受付済み・未集約の各時点の合成データをPostgreSQL 16で保存し、それぞれ空のDBに復元した。旧版では新しい提案IDで作成を再試行した。最終版では作成済みと結果不明の2件とも、再集約後の提案IDと操作IDが変わっても集約キーが一致し、復元側の作成試行は各0件だった。
- [追加の指摘](../../tickets/17-phase-2/AWOP-17-19-C9-ledger-review/20261222T095822Z-slot-1-attempt-01.md)を隔離DBで再現し、[再修正](../../tickets/17-phase-2/AWOP-17-19-C9-reconcile/20261222T101908Z-slot-1-attempt-02.md)後に再試験した。送信記録前の競合ではロック解放後に1回だけ作成した。模擬IssueのIDが別の提案と重複した試験は初期ダンプを復元し直し、作成済みの状態まで確認した。401拒否後に期限切れとなった予約は現登録なら再試行し、登録失効時と復元後は無効になった。2回の拒否後に試行1のDBから再起動した場合も、並行照会で再送はなかった。
- Control Planeの単体14件、HTTP契約12件、管理系7件、専用DBでの復元・競合・移動の各試験、全対象の型検査、Clippy、書式と差分の検査が成功した。
- [復旧手順の机上確認](../../tickets/17-phase-2/AWOP-17-20-C7-ledger/20261222T095005Z-slot-1-attempt-01.md)で、切り戻し時に外部書き込みの停止条件が抜けていた。Issueの対応が判明しても、RunnerのCheckpoint、Worktree、Local Git、Remoteの照合がすべて終わるまで停止を続ける。
- Opsの文書検査3種（`check-traceability`、`check-decision-mapping`、`check-open-decisions`）は、仕様PRの修正前（`bef93e4925ea`）と修正後で同じ指摘が残った。既存チケットの工数、判断と担当の対応、未決事項の件数を含む。今回変更した文書の相対リンクと見出し参照には不備がなかった。

## Findings

Runner #92の保存状態比較とWorkflowの判定を揃えた。Protocol #38の公開契約、Runner #92の実装、Ops #11の管理経路、Web #78の結果照会には今回の修正に伴う変更はない。旧形式や不完全な台帳で集約の対応を証明できない場合は、新規作成も保留される。

## Follow-up

外部連携は模擬先だけで確認した。実際のIssue操作、運用環境の復元、マージ、配布は行っていない。復旧時はDBとは別に保全した送信台帳が元環境の停止時点まで揃っていることを確認する。
