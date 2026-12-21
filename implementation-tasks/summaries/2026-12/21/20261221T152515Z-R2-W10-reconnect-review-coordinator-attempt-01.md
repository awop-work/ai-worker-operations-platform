# R2-W10　再開前に再び切断した場合の修正と公開経路の確認

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: spec、runner、control-plane
- Updated At: 2026-12-21T15:29:07Z

## 実行結果

停止した実行について、接続Aで報告した後、再開前に接続Bへ切り替わると、前の報告が残っているため新しい報告を送信・保存できなかった。再開には現接続の報告が必要で、実行枠が空いても待機が続いた。

[Runner #90](https://github.com/awop-work/awop-runner/pull/90) と [Control Plane #210](https://github.com/awop-work/awop-control-plane/pull/210) の修正後に、[停止報告](../../../17-phase-2/tickets/AWOP-17-23-C6.md)と[再開処理](../../../17-phase-2/tickets/AWOP-17-23-C1.md)を再確認した。両方の受け入れ条件を満たし、追加の2件も完了した。R2-W10は27件中27件。マージ、公開、実機検証の判定は別に行う。

## 変更Path

- awop-runner `54dfa203517c` → `8f9d9d5d8670`　`crates/awop-runner/src/runtime/` の `task_recovery.rs`、`recovery_session.rs`。[Runner側の記録](../../tickets/17-phase-2/AWOP-17-23-C10/20261221T151729Z-slot-1-attempt-01.md)
- awop-control-plane `1a001c415a45` → `bff74aac467f`　`crates/awop-control-plane/src/` の `runner_task_recovery.rs`、`runner_execution_recovery.rs`、`runner_task_receipt/recovery_test.rs`。[サーバー側の記録](../../tickets/17-phase-2/AWOP-17-23-C11/20261221T151802Z-slot-2-attempt-01.md)
- ai-worker-operations-platform [#298](https://github.com/awop-work/ai-worker-operations-platform/pull/298)　`implementation-tasks/` のチケット、実行順、対応表、検証記録。

## 検証

- Runnerで `cargo test --locked --offline -p awop-runner --lib recovery -- --test-threads=1` の22件が成功。隔離したGitと模擬サーバーで、応答が消えた場合と受領済みの場合を確認した。同じ接続では再起動しても同一の操作IDと内容で再送した。別接続では停止記録を残して再測定し、前の接続の受領記録だけでは命令を取得しなかった。
- サーバーで `cargo test --locked --offline -p awop-control-plane --lib --no-run` から得た試験実行ファイルを使い、専用PostgreSQL 16の移行済みDBを試験ごとに複製した。HTTPルーターを通す復旧15件、命令枠が残り1件の場合、空き待ちからの再試行の計17件が成功。`targets` と `retry` は別のDBでさらに2回ずつ成功した。
- 同じ旧実行の報告は接続AとBの2件が残った。Aからの遅着と操作IDの使い回しを拒否し、Bで同時に報告しても確定は1件。空きが出た後に同時に再開しても新しい実行は1件、開始命令と予約は対象の2リポジトリに各1件だった。中止、権限失効、作業状態の不一致では再開しなかった。
- 両側で使う共通契約 `72150786c891` と停止報告・受領記録の照合、変更箇所の書式検査、`git diff --check`、サーバーのClippyが成功した。Runnerとサーバーはそれぞれの試験で検証した。通常起動のMacと稼働サーバーを組み合わせた試験は[実機検証](../../../17-phase-2/tickets/AWOP-17-23-C4.md)に残る。

## Findings

- Protocol #36、Workflow #13、Web #76は各PRのレビューと今回の変更範囲を照合した。新たな契約、保存形式の移行、画面変更は不要だった。
- awop-ops `8172830f2c23` の `deployment/production/Caddyfile` で、Runnerの停止報告と取り込み確認、管理画面の問い合わせ一覧・詳細・履歴の5経路が許可パターンに一致しなかった。対照の命令取得、Finalizerの結果、AI提案一覧は一致した。設定例の検査に限り、稼働状況は未確認。
- awop-opsの文書検査 `check-traceability`、`check-decision-mapping`、`check-open-decisions` は変更前から失敗している。AWOP-12-01、A-25、B-09 を含む各検査の出力は修正前後で同じだった。チケットと着手順を再集計した結果、実行単位238件、完了206件、計739人日で、重複と依存の循環はなかった。

## Follow-up

[公開前に5経路とホスト分離を確認する](../../../17-phase-2/tickets/AWOP-17-22-C5.md)作業はR2-W11でawop-opsが担当する。設定例の修正と隔離試験を終え、同じ対象版と確認できるまで[公開候補](../../../17-phase-2/tickets/AWOP-17-25-C1.md)を確定しない。
