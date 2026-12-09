# Runnerの復旧時の報告権限と静的解析のプロセス境界

- Worker: coordinator
- Attempt: 復旧権限・解析プロセスの個別確認
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-12-05T11:08:03Z

## 検証

- R1の既存Git監査APIは、実行に紐づくセッション、復元世代、権限、未期限切れのLeaseを照合する。監査に同じ操作IDで再送できるのは、セッション、実行、ダイジェスト、結果も同じ場合である。監査を記録してもFinalizer結果の保存にはならない。 [R1レビュー](20261205T110400Z-review-r1-recovery-report-authority-contract-slot-1-attempt-01.md)
- Control Planeの通常の再開処理は、新しいセッションで新しい実行とLeaseを作成する。遅延したFinalizer後処理も、すでに保存済みで成功している結果を対象とする。Lease照会は現在の接続と対象Lease、通知済みコマンドのダイジェストを照合する読み取りである。結果不明の旧実行を更新する権限は、これらの経路では付与されない。根拠は `runner_task_resume.rs` の `10b203f9`、`runner_workflow_finalizer_recovery.rs` の `6bfc3291`、`runner_lease_check.rs` の `check`。
- R7の静的解析器は、署名を確認済みのRunner 0.2.1に同梱されたNode 24.22.3で動かした。署名済み配布物のリソースの実体パスを読取許可に指定し、空入力、TypeScriptのimport、JavaScriptの再export、解決不能なimport、構文エラーの5ケースで通常起動と出力が一致した。Nodeの子プロセスとWorkerスレッドの起動は、別の合成入力で拒否された。インストール先のシンボリックリンクを含むパスをそのまま使った最初の試行は、Nodeの読取権限で拒否された。 [R7レビュー](20261205T110355Z-review-r7-analysis-child-containment-capability-slot-2-attempt-01.md)
- 制限付きで起動した同梱静的解析器への入力を途中で止め、試験が所有する直接のプロセスだけに終了要求を送った。終了コードと回収を確認し、解析結果の出力がないことを確かめた。通常Runnerの停止処理にはこの制限を組み込んでいない。

## Findings

R1では旧操作を現在の権限と結び付けて報告する仕組みを確認できていない。R7で確認したのは静的解析器へのNodeの制限だけであり、通常Runnerが起動するGitやCodexの子孫を含めた停止は未確認。

## 変更Path

RunnerとControl Planeの製品コードに変更なし。
