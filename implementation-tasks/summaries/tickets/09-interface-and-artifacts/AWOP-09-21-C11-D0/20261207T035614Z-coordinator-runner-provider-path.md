# AWOP-09-21-C11-D0 実行Summary

- Worker: `coordinator`
- Attempt: Rust Runner 0.2.4のCLI探索修正
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-07T04:19:37Z

## 実行結果

署名済み0.2.3の `ai-agent check --provider CODEX` は、現行LaunchAgentと同じ検索先では `NOT_INSTALLED` を返した。固定の検索先で同じコマンドを実行すると `READY`、`AUTHENTICATED` になった。旧TypeScript版 `84ab9b8` は固定の検索先をCLI検出と起動に使用する。Rust配布版と同じツリーの `db5df688` から、両方で固定の検索先と同じ実行ファイル選択処理を使う0.2.4を作り、PR #72に反映した。

## 変更Path

- `crates/awop-runner/src/cli_adapters/{availability,mod,process_io}.rs`
- `crates/awop-runner/src/runtime/installed_conversation.rs`
- `crates/awop-runner/Cargo.toml`、`Cargo.lock`、`package.json`、`package-lock.json`

## 検証

- LaunchAgentと同じ検索先で、署名済み0.2.3は `NOT_INSTALLED`、修正後の0.2.4のローカルビルドは `READY`、`AUTHENTICATED`。この確認では既存のCLIを起動し、ローカルの認証状態を読んだ。
- 会話の既存試験を更新し、親PATHにProviderがない条件では修正前に失敗、修正後に成功。検索処理を試験でも共用するレビュー修正後の `f2165f7` で、CLI検出、会話処理、再送、保存、停止を含む対象11件が成功した。
- 初回修正版のライブラリ試験の330件が成功した。ソケット作成が拒否された4件は同じテストバイナリで成功を確認した。既存のignoredは5件。
- `cargo fmt --all -- --check`、`git diff --check`、0.2.4の配布メタデータの一致を確認した。
- `f2165f7` の配布物を署名し、AppとDMGの公証、埋込チケット、DMGチェックサムを確認した。DMGのSHA-256は `45cb5efe0ef74bb82bc88c1392fe3b31b9b32acd65646fa22e49f9694b6a1f11`。このMacを署名済み0.2.4に更新後、登録ファイルの一致と通常起動からのCodex検出を確認した。
- GitHub Actions `47745741094` の必須CIが成功した。Runner PR #72を `d692e92b4ca253c3ad7ebc0e0b92c67714fab188` にマージし、mainのツリーが検証済みコミットおよび署名済み0.2.4と同じことを確認した。

## Findings

- Stagingへ返した既存結果の識別子は `REQUEST_MESSAGE` のRunner adapterが作った安全停止の算出値と一致した。当時の段階別診断は保存されていない。現在のLaunchAgent条件でのCLI検出失敗は再現できた。
- 旧版調査の補助判定はfinding-1が低確信の `NO_FIX`、finding-2〜6が `UNRESOLVED`。旧版の公開理由、診断の条件・記録範囲とソースの所在を対象とする。補助判定が挙げた実装確認の確信度も閾値未満だった。Coordinatorは配布版と旧版の固定ソース、診断ファイルの有無、署名済みCLIの実測を照合し、修正箇所をCLIの検索処理に特定した。
- PR #72の独立レビューは完了。finding-1の補助判定は低確信の `REQUIRED_FIX`。実差分では試験だけが実行ファイルを直接指定していたため、Coordinatorは試験も同じディレクトリ走査を通す変更を必要と判断した。修正は `f2165f7`。

## Follow-up

- 承認を受けて追加した依頼のCodex応答とVPS保存は [Stagingの会話往復](../AWOP-09-21-C14/20261207T041240Z-coordinator-staging-conversation-success.md) に記録した。
