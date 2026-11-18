# Runner Worktreeの検証結果整理

- Worker: Coordinator
- Attempt: 隔離環境での候補確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-06T16:37:00Z

## 実行結果

Worktreeの入力・境界確認を、独自エラーを生成して再判定する処理から、既存の検証結果を呼出元で扱う候補に整理した。外部境界で必要な失敗は組み込みのErrorで表し、Git操作前後の安全確認と処理順は維持する。候補は隔離コピーにのみあり、実際のRunnerには未反映。

## 変更Path

- 候補: `src/repository/task-worktree-lifecycle*.ts`、`src/execution/runner-task-ingress.ts`、`src/finalizer/task-worktree-binding.ts`、`src/runtime/task-checkpoint-host.ts`、`src/runtime/task-workflow-host.ts`、対応する既存テスト。
- 実Repository: なし。

## 検証

- 製品とテスト全体のTypeScript型検査: 成功。
- 対象Unit Test: 選択した174件が成功。1件は実Git確認にまとめた。
- テストのみの追加調整後、対象14件: 成功。
- 実Git・Workflow・Checkpointを使う選択テスト: 10件が成功。未選択のテストはこの件数に含まない。
- Worktreeの実Git上で変更内容の観測、偽装結果の拒否、検証中のファイル変更や復元の検出を確認する既存統合テスト: 1件が成功。隔離コピーのfixtureだけをローカル複製に変更し、既存の検証条件は維持した。
- `tests/integration/awop-04-13-runner-workflow.test.ts` の `result identity normal claim ingress retains exit-0 workflow evidence on HTTP retry and Journal replay` と `exit-1` の2ケース: 成功。channel親ディレクトリとrequestファイルを同一内容の別ファイルへ差し替えても安全停止する確認を追加した。テスト型検査も成功。
- 実GitのWorktree作成完了後に失敗応答または例外を注入する調査: 2件が成功。成功記録を残さず、再試行は重複作成せずに既存Worktreeを再利用した。Git操作の途中でプロセスが停止する状況を再現したものではない。
- 同じ候補の隔離生成物に、偽造権限の受入、Git作成失敗の無視、Git例外の成功扱いを個別に注入したところ、既存テストが3件とも検出した。変更のない候補では対象テストが成功した。
- 実Repositoryに対する候補差分の適用確認: 成功。Commit、Push、外部接続は行っていない。

## Findings

- 異なるTaskのWorktree権限を受け取った場合は処理開始前に拒否されること、Git操作途中の失敗後に再試行できることを対象テストで確認した。
- 別Taskの発行済み権限をテスト用Resolverから返すと、現行Ingressは実行境界が拒否する前に対象Task側のBindingを公開した。プロセスは開始されない。通常のproduction resolverからこの不一致へ到達できるかは未確認で、候補差分はこの既存動作を変更していない。
- 実Repositoryと隔離コピーを比較し、製品コードの違いは候補差分の6ファイル、テスト本体の違いは候補差分の6ファイルに限ることを確認した。実Repositoryにだけある過去のテスト生成ディレクトリは変更していない。
- 元TaskのJev検証計画評価は、この候補の結果を得る前のものであり、正式受入は未了。

## Follow-up

- 保存済みの元セッションで新しい検証根拠を対象評価に反映し、実Repositoryへの反映と受入を進める。
