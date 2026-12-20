# R2-W09 再開と提出先の結合試験

- Worker: Coordinator
- Attempt: 手動記録 02
- Outcome: completed
- Execution Repository: spec、protocol、control-plane、runner、web、workflow、ops
- Updated At: 2026-12-20T04:34:34Z

## 実行結果

[前回の記録](../19/20261219T184258Z-R2-W09-integration-coordinator-attempt-01.md)の後、通信断からの復旧、通常再開の認証条件と実装、PR提出先の照合を追加した。[R2-W09](../../../EXECUTION_ORDER.md#r2-w09)は今回の16件と前回までに終えた旧受領の確認の計17件。再開操作を受け付けた後に応答が消えた場合も、再送で実行を重複させず、サーバーとRunnerで同じ実行IDを確認した。

## 変更Path

- awop-protocol #35 `af7c0d23d804` の受領・再開と受付通知に関する定義を、awop-web #75 `b0790fe25138`、awop-runner #89 `5eec6e4ef5ec`、awop-control-plane `1a06caa7b05e` に固定した。
- awop-runner の `crates/awop-runner/src/` 配下の `runtime/`、`state/`、`transport/` と該当試験で、中断記録・CLIの本人確認・操作ID・停止済みの実行を照合。
- awop-control-plane の `crates/awop-control-plane/src/` にある `runner_task_receipt.rs`、`runner_task_resume.rs`、`task_submission.rs` と同名ディレクトリ、`browser_finalizer_start.rs` と関連試験で、現在の許可と検証結果を確認。
- spec の `implementation-tasks/17-phase-2/tickets/` と `implementation-tasks/EXECUTION_ORDER.md` に判定条件、検証した経路、未接続の区間を記載した。

## 検証

- サーバーの `cargo test --offline --locked -p awop-control-plane --lib` で受領関連9件、Git操作関連11件に合格。一時的に用意したPostgreSQL 16でDB試験を `--ignored --exact` で実行し、同じソースで29件が成功。受領・再選択・旧受領・再開に伴う保存、再送、他人の拒否、手動・自動の開始と古い証跡の拒否を確認した。HTTP操作一覧の検査も成功した。
- 隔離したRunnerとサーバーの試験用コピーに通信を渡す処理を追加した。模擬AIとローカルGitを使い、通常再開、停止時と実装結果保存時の応答消失、再承認後のWebとCLIからの自動・手動再開、未確定の変更、認証失効、競合の計12件が成功した。試験用の利用者IDとリポジトリ名を揃え、実装側の照合は変更していない。
- RunnerではMac上の関連試験40件とLinux ARM64の単体13件が成功。外部通信を遮断した3コンテナで、接続失効後の再送、許可停止、中止済み、対象不一致、通常受領、隔離失敗を確認した。さらにプロセス再起動時は試験側で隔離用の2処理を起動し直し、再認証後の明示操作で1回だけ開始し結果を1回受け取った。

## Findings

- CLIの本人確認を新しく登録するときに一度403が返った。通常再開の受付前に起き、同じ試験を単独で2回、全体で1回再実行して成功した。原因は未確定。認証条件は緩和していない。
- 登録時の基準がmain、提出先がdevelopの場合は、審査記録を試験で用意した。統合確認結果のHTTP受理と、完全な記録からの完了判定は別々に検証した。実際のGitHub操作や実AI、隔離の自動復旧、本番配布は試していない。

## Follow-up

- [Git操作と統合確認](../../../17-phase-2/tickets/AWOP-17-14-C5.md)で、別の提出先を選んだ場合の再検証・審査記録の生成と、取り込みの照会結果から完了までを確認する。
- awop-workflow #12を取り込んだ後にサーバーの固定版を更新して受領時の競合判定を再検証する。同じプロジェクト内で予約が変わったら再判定が済むまで再開しない。
- awop-ops #9の本番HTTPS確認前に、管理用のDNSを通常画面と同じVPSへ向ける。今回の確認は隔離環境のみ。
