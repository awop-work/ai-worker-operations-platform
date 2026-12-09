# AWOP-09-19-C11-D2 レビュー中のFinalizerと再開条件

- Worker: Coordinator
- Attempt: 通常RESUMEへの統合案と既存の照合証跡を確認
- Outcome: partial
- Execution Repository: control-plane、runner、protocol
- Updated At: 2026-12-05T15:07:25Z

## 実行結果

旧Finalizerの結果を通常の `RESUME` 要求に載せる案には制約がある。既存の `RESUME` は `WAITING` のTaskだけを受け付ける。一方、Finalizerは `REVIEW` で割り当てられる場合があり、Lease期限切れ処理が `WAITING` に移す対象は `IN_PROGRESS` だけだった。旧割当が期限切れでもTaskが `REVIEW` のまま残った既存の実DB試験と一致する。

## 変更Path

- 製品コード、API、DB定義の変更なし。

## 検証

- `runner_task_resume.rs@10b203f9` の `WAITING` 条件、`lease_expiry_worker.rs@1897bbee:172–206` の状態条件と `runner_finalizer_queue.rs@1b68eac3:240–255` の対象を照合した。
- `browser_finalizer_start.rs@e3a5baff:130–210,212–259` は、前段を確認する際に現行の実行と検証Snapshotに加え、通常配送で保存された成功結果を必要とする。既存の `evidence` は `RECONCILIATION` を許し、Project、Task、世代、内容のDigest、安全な要約を保存できる。現在の作業ツリーの `prisma/models/map-artifact-audit.prisma@2b4e1ff9:243–278` と初期Migrationの制約を確認した。

## Findings

- 既存の通常 `RESUME` だけでは、`REVIEW` の旧割当を照合できない。旧操作の完了を確認する入口は、Taskを実行可能にする判断から独立させる必要がある。Gitの状態が一致しても、誰がその変更を書き込んだかは観測だけでは分からないため、照合結果は元の操作結果と区別して記録する。[設計レビュー](../../../2026-12/05/20261205T150243Z-review-r1-current-execution-recovery-design-slot-2-attempt-02.md)

## Follow-up

- 既存の認証と `RECONCILIATION` 証跡を再利用する前提で、`REVIEW` と `WAITING` の両方から旧割当を照合できる最小契約を検証する。保存済みの認可と現在の検証Snapshotを再確認できた場合にだけ、承認済みの後続処理と配布前の排出に反映する。
