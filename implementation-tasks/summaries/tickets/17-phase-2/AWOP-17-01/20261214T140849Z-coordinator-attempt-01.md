# AWOP-17-01 実行Summary

- Worker: coordinator
- Attempt: 手動記録／受領応答の欠落と再照会
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T14:08:49Z

## 実行結果

受領が確定したあとで応答を失っても、WebとRunnerが照会した結果は専用DBに残った元の実行と一致した。照会による割当、実行、開始指示の重複はなかった。

## 変更Path

- `implementation-tasks/17-phase-2/tickets/AWOP-17-01*.md`、`implementation-tasks/EXECUTION_ORDER.md`、`detailed-design/api/README.md`
- 比較対象は awop-protocol `7642fd65b`、awop-control-plane #201 `09914f1b5`、awop-web #67 `2fb137482`、awop-runner の `crates/awop-runner/src/runtime/task_cli.rs`（`cf6714b4c2c2`）と `crates/awop-runner/src/state/cli_task.rs`（`7b84cdd15425`）。

## 検証

- 専用PostgreSQL 16に81件の移行を適用した。HTTPハンドラーを呼び出し、操作前後の担当、版、実行、Lease、予約と開始指示を照合した。
- 書き込み前の接続不能では一時利用不能、監査制約違反によるロールバックでは確定した保存失敗となった。COMMIT中の接続断では結果不明となった。確定後の応答を破棄して接続を閉じ、再接続すると同じ実行を特定できた。障害の挿入には隔離した試験用コピーも使用した。
- サーバーから得た合成データの応答をWebの描画とRunnerの再起動後の状態復元に渡した。両方で送信は一度だけだった。Webでは本人への再割り当てと画面切り替えを、Runnerでは旧操作の失効と権限拒否を確認した。
- 担当解除後に別メンバーから再割り当てした。元の操作は失効し、受付の再開と競合なしの試験条件を設定した後、新しい明示操作で有効な受領と開始待ちの指示はそれぞれ1件になった。
- 既存の担当解除試験では旧期待値の503を再現した。固定契約に合わせて500と `DB_WRITE_FAILED` だけを期待するように直し、状態全体のロールバックを含む試験が通った。

## Findings

[サーバー](../../../../17-phase-2/tickets/AWOP-17-01-C2.md)は対象・本人・権限と元の要求を照合する。[Web](../../../../17-phase-2/tickets/AWOP-17-01-C3.md)と[Runner](../../../../17-phase-2/tickets/AWOP-17-01-C4.md)は、保存結果が分からない間は再送しない。実ブラウザと稼働中のRunnerを同時にサーバーへ接続する試験は行っていない。

## Follow-up

実端末での登録から結果の返送までは、通常起動したMacの復旧とARM64コンテナの接続受け入れで追跡する。受領試験のために起動した一時DBは終了した。
