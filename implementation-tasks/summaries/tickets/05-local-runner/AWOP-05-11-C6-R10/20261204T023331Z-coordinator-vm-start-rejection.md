# AWOP-05-11-C6-R10 実行Summary

- Task: AWOP-05-11-C6-R10
- Worker: coordinator
- Attempt: manual-vm-start-rejection-20261204T023331Z
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-04T02:33:31Z

## 実行結果

認証済みのVM開始拒否結果で、資源の解放まで確認した場合は旧版と同じ `FAILED`、`started=true`、終了コードなしを返す。Runner内の結果と既存HTTPへの投影で同じ値を使う。開始拒否は作業の成功を示さず、解放を確認できない場合は既存の `RELEASE_BLOCKER` となる。

## 変更Path

- `crates/awop-runner/src/security/vm_result.rs`
- `crates/awop-runner/src/security/vm_boundary.rs`
- `crates/awop-runner/src/execution/vm_fixture.rs`
- `crates/awop-runner/src/runtime/installed_vm_task.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib --quiet` が288件成功、失敗0、既定のignore 3件。短い専用一時ディレクトリを試験に使い、終了時に削除した。
- 追加した試験で、認証済み開始拒否の `started` とHTTP投影、終了コードなし、全資源解放の証拠、解放が未確認の場合の `RELEASE_BLOCKER`、ホスト結果がない場合の `started=false` を確認した。
- 対象4ファイルの `git diff --check` が成功。

## Findings

- 旧Runner `84ab9b8` の `src/security/vm-task-os-boundary.ts` は `START_REJECTED` を終了コードなしの `FAILED` に変換し、`src/execution/task-execution-contract.ts` はホストに処理を渡した実行に `started=true` を設定する。
- Runnerの起点は `1699715` のローカル作業ツリー。先に受け入れた資源保持のattempt 03とは別に、開始結果の差をCoordinatorが修正した。

## Follow-up

- 実Guestと配布版の試験はG1・G2に残す。
