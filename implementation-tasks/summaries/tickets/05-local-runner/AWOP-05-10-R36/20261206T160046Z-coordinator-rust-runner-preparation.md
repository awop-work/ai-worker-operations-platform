# AWOP-05-10-R36 実行Summary

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T16:00:46Z

## 実行結果

Runner `6c62899` を基点に、通常起動の接続済みセッションから準備通知を送る候補を作成した。既存の同意・認証・Git識別・復旧確認を使い、準備通知を受けても一般Taskのローカル受領許可は立てない。実行ホストを持つ既存経路は従来の照合を使う。

通常起動の準備処理で復旧保留を検出した場合は待機する。通知の間隔は作業ポーリング設定を尊重しつつ最大10秒とし、Control Plane側で予定している30秒の有効期限より短くした。1件目の通知の応答時にセッションまたは登録が切り替わった場合、次のRepositoryへの通知を続けないことを既存fixtureに加えた。

## 変更Path

- `crates/awop-runner/src/availability.rs`
- `crates/awop-runner/src/availability/installed.rs`
- `crates/awop-runner/src/runtime.rs`

## 検証

- Protocolの候補を使う隔離検証で `cargo test -p awop-runner --lib --offline --locked availability` は6件成功。続けて `runtime::commands`、`runtime::execution`、`runtime::recovery_session` を一括実行し21件成功。失敗と対象内のskipはいずれも0。
- `cargo fmt --all -- --check`、`git diff --check`、試験と変更候補の3ファイルの一致を確認した。試験時の依存先の差し替えは隔離コピーだけで行った。

## Follow-up

- 実際の通常起動で、TaskHostなしのセッションが準備通知を送ることを結合試験で確認する。Control Plane側の処理とProtocol固定先を揃えたあと、署名済みRunnerとStagingで確認する。
