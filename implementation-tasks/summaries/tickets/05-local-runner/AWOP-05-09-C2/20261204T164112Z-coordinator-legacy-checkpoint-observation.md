# AWOP-05-09-C2 旧Checkpointの停止記録

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-04T16:41:12Z

## 実行結果

既存のTypeScript統合試験から、自然終了時の `CHECKPOINT` と実行中の `STOP` が実際に保存するCheckpoint、操作履歴、受領証を取得した。ステージ済みと未ステージの変更が同時にあるWorktreeでも、両経路が旧形式の受領証を返した。Rustでの旧Worktreeの再開は未実装。

## 変更Path

- 製品コードの変更なし。試験の観測用データは作業用ディレクトリに保存した。

## 検証

- `.test-dist/tests/integration/awop-04-13-normal-checkpoint.test.js` の `natural` と `stop` を、既存のコンパイル済み試験から実行して両方成功。停止記録を保存する時点に、同じファイルでステージ済みと未ステージの変更を加えたケースも両方成功した。試験はローカルのGitと模擬HTTPを使用した。
- 同じ試験のコマンド種別を `AI_CLI` に置き換えた場合はプロセスの起動を確認できず、旧AI CLIの記録は取得できなかった。成功した2経路の試験コマンドは `REPOSITORY_COMMAND`。

## Findings

- 旧版 `runner@84ab9b8` の `src/execution/runner-task-ingress.ts` と `src/runtime/task-checkpoint-host.ts` の処理どおり、どちらの成功経路でも `CHECKPOINT` の操作行に受領証と `SAFE_STOP` がある。
- 自然終了は元の `EXECUTE` をCheckpoint作成時に完了済みとして記録する。実行中の停止では作成時点で元の `EXECUTE` は `STARTED`、停止後の操作履歴では `UNKNOWN` となり、対応結果は `INTERRUPTED` と `SAFE_STOP` を持つ。後者の受領証の `completedOperation` はnullだった。
- Rustの現行 `crates/awop-runner/src/recovery/local.rs` と `crates/awop-runner/src/runtime/lease_checkpoint/normal.rs` はこの保存形式で停止確認・履歴照合を通せない。Workerの2試行は再現と既存試験を完了した。Rustの修正と再開の受入は未完了。

## Follow-up

- 旧 `UNKNOWN` を停止の証拠として使えるのは、同じ元命令を指す検証済みの停止受領証に対応するときに限る。既存の外部操作の確認とWorktreeの所有範囲を保ち、Rustの通常再開と再取得で変更ファイルとindexが保持されることを検証する。
