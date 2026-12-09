# AWOP-09-19-C11-D2 再開前の旧Finalizer照合

- Worker: Coordinator
- Attempt: 現行の認可で旧割当を解消できる経路の確認
- Outcome: partial
- Execution Repository: control-plane、runner、protocol
- Updated At: 2026-12-05T14:48:55Z

## 実行結果

Runnerには、旧操作の対象となったCommit、Remote ref、PRを読み取る既存処理がある。Control PlaneのGit報告は現行Executionへの認可が必要で、旧割当の結果を解消しない。Finalizer resultの通常配送も旧割当のSessionとの一致を要求する。[設計レビュー](../../../2026-12/05/20261205T125447Z-review-r1-current-execution-recovery-design-slot-1-attempt-01.md)

旧Git操作が未確認の場合、Runnerは通常の `RESUME` を送る前にローカルJournalの照合で止まる。レビューで提案された新Executionの取得後に照合する順序では、このケースは復旧できない。現行の認可を維持するには、再開前の現Sessionの権限と旧操作の対象を結び付けて、照合結果を記録する契約が必要になる。

## 変更Path

- 製品コード、API、DB定義の変更なし。

## 検証

- Runnerの `runtime/task_cli.rs@c5397eab:352–362,390–418`、`runtime/recovery_session.rs@dcfbae95:37–51`、`recovery/local.rs@a6963257:208–218,326–335` で再開前の照合順序を確認した。
- Control Planeの `runner_task_liveness.rs@667cd680:238–285` と `runner_finalizer_queue.rs@1b68eac3:388–455` で保存先と現行Sessionの照合条件を確認した。

## Findings

- 既存のGit読取、認可、再開順序、排出判定に関する観察と再試行条件は、実装と直前の実DB試験に照合した。Jevは新旧操作を結ぶ契約の指摘を `REQUIRED_FIX`、その他8観察を `UNRESOLVED` とし、いずれも承認の根拠には採用していない。Coordinatorは旧Executionの更新を拒否するAC-08を維持し、再開前の観測契約が必要と判断した。[排出の実DB検証](20261205T124222Z-coordinator-expired-finalizer-deployment-drain.md)

## Follow-up

- 現行の排出保留を維持するか、再開前の復旧経路を実装するかは仕様判断を待つ。外部操作の結果が確認できない場合は、どちらの方針でも排出を保留する。
