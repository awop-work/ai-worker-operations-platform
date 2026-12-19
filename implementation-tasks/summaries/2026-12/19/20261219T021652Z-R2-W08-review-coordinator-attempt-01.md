# R2-W08 レビュー指摘の修正と再検証

- Worker: Coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: workflow、runner、control-plane、web、spec
- Updated At: 2026-12-19T02:16:52Z

## 実行結果

[初回試験](./20261219T011944Z-R2-W08-integration-coordinator-attempt-01.md)の後に寄せられた指摘6件を確認した。製品の4件を修正し、[資料 #296](https://github.com/awop-work/ai-worker-operations-platform/pull/296#pullrequestreview-6420750412)で指摘された完了集計と統合確認の条件も見直した。元の4件は再検証を終えてから完了数に戻した。修正4件を含む[R2-W08](../../../EXECUTION_ORDER.md#r2-w08)は16件、第2フェーズ全体では205件中161件が完了した。

| 対象のレビュー | 確認した版と修正版 | 作業と検証 |
| --- | --- | --- |
| [awop-workflow #11](https://github.com/awop-work/awop-workflow/pull/11#pullrequestreview-6420749879) | `acb17ea776a8` → `e44f2a44b71f` | [AWOP-17-14-C21](../../../17-phase-2/tickets/AWOP-17-14-C21.md) ・ [検証記録](../../tickets/17-phase-2/AWOP-17-14-C21/20261219T020228Z-slot-2-attempt-01.md) |
| [awop-runner #88](https://github.com/awop-work/awop-runner/pull/88#pullrequestreview-6420750004) | `f340782675e8` → `6291bb9e5a43` | [AWOP-17-16-C7](../../../17-phase-2/tickets/AWOP-17-16-C7.md) ・ [検証記録](../../tickets/17-phase-2/AWOP-17-16-C7/20261219T020016Z-slot-1-attempt-01.md) |
| [awop-control-plane #208](https://github.com/awop-work/awop-control-plane/pull/208#pullrequestreview-6420750142) | `05fe66bce6ed` → `aa46f0a7f8ed` | [AWOP-17-10-C10](../../../17-phase-2/tickets/AWOP-17-10-C10.md) ・ [検証記録](../../tickets/17-phase-2/AWOP-17-10-C10/20261219T015839Z-slot-3-attempt-01.md) |
| [awop-web #74](https://github.com/awop-work/awop-web/pull/74#pullrequestreview-6420750261) | `20ac1c6ede46` → `42ab7ff8d9f8` | [AWOP-17-12-C5](../../../17-phase-2/tickets/AWOP-17-12-C5.md) ・ [検証記録](../../tickets/17-phase-2/AWOP-17-12-C5/20261219T021604Z-slot-1-attempt-02.md) |

## 変更Path

- Workflow は `src/execution_result/`、`src/integration_confirmation/`、`src/finalizer_queue/` と結果受付、`tests/support/`。
- Runner は `crates/awop-runner/src/analysis/` のGit読み取り、参照先の解析と回帰試験。
- Control Plane は `crates/awop-control-plane/src/` の再指示、通常照会、HTTP試験と `prisma/migrations/20261220010000_task_repairs/migration.sql`。
- Web は `src/app/project-dashboard/` の詳細と通知、`tests/project-dashboard/` の画面試験。
- 資料は `implementation-tasks/` の進捗、見積もり、該当チケット、検証記録。元の作業ツリーの既存差分58件は含めていない。

## 検証

- Workflow の `cargo test --locked --offline -p awop-workflow --lib` で96件が合格。専用PostgreSQLで `receipt_database` の `implementation_completion_and_replay` を実行した。単一2通りと、2件の変更の有無と順序を変えた8通りで、空差分・検証・合格記録の欠落、片方の未統合、選択の変更、確認依頼と再送を検査。条件が揃うまで後続は待機し、完了履歴は1件だった。サーバーと修正したWorkflowを隔離環境で組み合わせ、単一の提出先が `develop` の場合の確認用HTTP照会と完了も検証した。
- Runner の `cargo test --locked --offline -p awop-runner --lib` を増分解析、Git読み取り、多言語解析に絞り19件が合格。ローカルGitとTypeScript解析器で新規import、再エクスポート、隣接ファイルからの参照、削除した参照を検査。Rustではモジュールの宣言と読取失敗を試した。更新対象のファイルと、参照を確かめるために読んだファイルを区別できた。
- Control Plane の `cargo test --locked --offline -p awop-control-plane --lib repair` の単体試験に加え、通常は除外される `task_repairs_migration`、`task_repairs_http`、`task_repairs_pending_http` を別々の専用DBで実行し合格。承認、競合、実行権限、安全停止、受領権限のため5件が保留でも、並行した照会で6件目を一度だけ発行した。承認後も実行枠が空くまで先頭は待機し、解放後に履歴を保ったまま再開した。移行時の既存指示と失敗時の巻き戻しも検査した。
- Web は[初回修正](../../tickets/17-phase-2/AWOP-17-12-C5/20261219T021015Z-slot-3-attempt-01.md)後に、非表示の別タブへ切り替えてから本人のチケットが表示される場合に、確認済みの通知が未読のまま残ることを再現した。再修正後は `npm run typecheck` と `npm run lint` に成功（既存の警告14件）。`npm run test:normal` は93件、`npm run test:ui` は通知関連16件を含む883件が合格。模擬APIで初回の一覧と個別照会の順序を入れ替え、表示後の新着を既読にしないことを確認した。非表示の別タブでも初めて表示された時点の確定位置だけを一度送信した。
- `git diff --check`、チケットと着手順の照合、相対リンクの検査に合格。資料22件の相対リンク1,213件と、205件の依存順・状態・工数を照合した。awop-ops で `npm run check:traceability`、`npm run check:decision-mapping`、`npm run check:open-decisions` は失敗した。3件とも修正前の資料と出力が一致し、新しい指摘はなかった。

## Findings

PR作成後、オフラインや認証失敗で照会できない場合は `REVIEW`。追跡中のPRを調べて統合を確定できないと判明したら `WAITING` で担当者に確認を求める。どちらも統合の根拠がない変更は完了にしない。負荷計測については修正指摘がなく、再計測していない。

## Follow-up

- [統合結果の受理](../../../17-phase-2/tickets/AWOP-17-14-C5.md)では、通常の受領から複数リポジトリの命令を取得し、サーバーが確認結果と理由を保存側へ渡すところまで試す。今回の複数対象の試験は発行済みの命令と予約を用意し、結果保存から確認した。
- [増分の保存と履歴表示](../../../17-phase-2/tickets/AWOP-17-16-C4.md)は通常起動でのマップ取得と合わせて確認する。必要な参照を解決できない場合や32回で解析が収束しない場合は既存のマップを保つ。
- [Runnerへの再指示の引き継ぎ](../../../17-phase-2/tickets/AWOP-17-10-C9.md)、[通知の実配信と保存](../../../17-phase-2/tickets/AWOP-17-12-C2.md)、[実機間の同期](../../../17-phase-2/tickets/AWOP-17-12-C4.md)は後続。マージと配布は行っていない。
