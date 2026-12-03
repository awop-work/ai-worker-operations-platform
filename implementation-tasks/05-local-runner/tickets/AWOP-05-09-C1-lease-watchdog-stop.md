# AWOP-05-09-C1: Lease watchdogとprocess停止

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-09-C0、AWOP-05-08-I1-R5、B-03
- 発生元：PR #81 再レビュー High 3

## Write Scope

- `src/local-runner/heartbeat-lease.ts`
- `src/local-runner/runner-task-ingress.ts`
- `tests/unit/awop-05-05-heartbeat-lease.test.ts`
- `tests/integration/awop-05-05-heartbeat-lease.test.ts`
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-09-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

AWOP-05-09-C0のCheckpoint本体、Operation Journal本体、Process Group本体、Transport／Session、Credential Store／Keychain、Schema／Migration、Package、Ticket statusは変更しない。既存のC0 Checkpoint契約を利用し、別のCheckpoint形式や即時Cancel経路を作らない。

## 目的

Lease更新不能をLocal Runnerで検出し、Checkpoint保存後にTask process groupを期限付きで停止する。

## 対象

- [x] 60秒のLease更新失敗を検出するlocal watchdogを実装する
- [x] 新規Command受付を停止してCheckpoint保存を開始する
- [x] SIGTERM送信と30秒後のSIGKILLを実装する
- [x] process消滅確認前に重い実行枠を再利用しない
- [x] Cancel済みTaskの旧Executionに属するAI CLI、Test、Build、Repository由来Commandのprocess groupを終了し、消滅を確認する

PR #81の再レビューHigh 3に対応し、単発の`RENEWAL_FAILED`では停止せず、10秒間隔の再試行と60秒の連続失敗窓を保持する。途中成功は窓をリセットし、60秒到達後だけCheckpoint保存、正常停止、30秒後の強制終了へ進める。Session／Credential失効など即時停止が必要な理由は、通常のLease更新失敗と混同しない。

## 対象外

- Server側WAITING状態機械
- 再接続時の新Execution作成

## 受け入れ条件

- [x] Leaseを60秒更新できない場合に新規Commandを開始しない
- [x] 正常停止しないprocess groupを30秒後に強制終了する
- [x] process消滅前に実行枠を再利用しない
- [x] Cancel済みTaskのstale Resultと再開を拒否する前提となる旧processの消滅を確認し、Worktree自動削除やRemote操作を行わない

## 検証

- [x] watchdogのUnit Test
- [x] TERM無視processのIntegration Test
- [x] controlled-clockで10〜50秒の連続失敗中の生存、途中成功によるreset、60秒での停止開始、Checkpoint／正常停止失敗時だけのforceを検証する

## Coordinator Review

- Worker-1 attempt-04 の `completed` Reportを収集し、`runner-task-ingress.ts`とRunner境界Integration Testの差分およびSummaryを確認した。
- 既存C0 `CheckpointInput`／`CheckpointStore`へ配線し、C1独自の永続形式を追加していない。Lease loss時にRunner／旧Session／restore generation／Task契約／失敗理由／停止期限をFactoryへ渡し、保存中は新規receiptを拒否する。
- 60秒連続Lease更新失敗、途中成功によるリセット、Checkpoint保存、SIGTERM、30秒後SIGKILL、process group消滅確認、旧Session通知と新Executionの分離を対象Testで確認した。Worktree自動削除・Remote操作・再接続新Executionは対象外のまま維持した。
- 検証: 対象Unit／Integration 41件、`npm run typecheck:runner`、対象ESLint、`git diff --check`が成功。Repository全体回帰はIntegration Gate／PR CIへ委譲する。
- 未解決の外部Blockerはなく、Acceptance Criteriaを満たすため、Coordinatorが`_accept`する。
