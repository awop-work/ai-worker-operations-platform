# AWOP-09-19-C11-D1 復旧時のDraft PRの作成元

- Worker: Coordinator
- Attempt: PR作成元の照合を再現
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T16:09:52Z

## 実行結果

Draft PRの復旧照合では、PRのURLで宛先リポジトリを確認していた。作成元リポジトリの情報がないため、宛先、ブランチ名、コミットSHAが一致するフォーク由来のPRも完了と判定した。

## 変更Path

- なし。

## 検証

- `rustc` で現行のPR応答パーサーと照合処理を抜き出した試験をビルドし、合成レスポンスで再現した。同じリポジトリからのPRとフォーク由来のPRは通り、宛先URLが別リポジトリのPRは拒否された。GitHubへの接続は行っていない。
- 受け入れ済みProtocolをローカルで参照して `cargo test --locked --offline -p awop-runner --lib recovery_observation` を実行した。元の2件は成功した。作成元リポジトリの違いを扱う試験は未実装だった。

## Findings

- `repository/system_worktree/finalizer/remote.rs@c398e808:126–164,255–281` は作成元リポジトリを取得せず、`finalizer/reconcile.rs@f45dbdb:4–59` は宛先URLとブランチ、SHAだけで照合する。切断前に予定していたPRの作成元はこの情報では確認できない。

## Follow-up

- 作成元も一致した場合だけ完了を記録できるようにする。作成元を確認できない場合は保留する。フォーク由来または情報欠落時にGit書き込みを要求しないことを合成試験で確認する。
