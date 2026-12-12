# AWOP-05-11 実行Summary

- Task: AWOP-05-11
- Worker: coordinator
- Attempt: Rust Runner 0.2.4に含まれる実機試験用の入口の照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T05:32:45Z

## 実行結果

導入済みのRust Runner 0.2.4について、アプリの署名が有効であることを確認した。アプリ起動ファイル、Rust実行ファイル、VM試験用Hostは、署名済み配布時に保管した作業コピーと同じだった。Rust実行ファイルには既存の試験用fixture識別子が含まれる。配布時のソース `f2165f7` の `crates/awop-runner/src/main.rs` と `config.rs` にも、明示指定された試験境界を選ぶ処理がある。

## 変更Path

- なし。

## 検証

- `codesign --verify --deep --strict` で導入済みアプリの署名を検証し、配布時のDMGと導入済みの3ファイルを `shasum -a 256` で照合した。DMGは配布記録に一致し、3ファイルは配布時の作業コピーに一致した。
- 既存のStaging記録、2026年9月の署名済み旧RunnerによるTransport受入、2026年11月30日のStaging撤去記録を照合した。今回、Runnerの再起動、VM起動、依頼起票、VPSの変更は行っていない。

## Findings

- 既存の試験経路には、対応したHost・Guest・専用Worktreeと合成コマンドの条件がある。導入済みの配布物に試験入口があることを確認した。旧試験の成功だけでは、現行Stagingでの適合やGuestの準備完了は判断できない。
- Stagingの固定Task配信経路と `awop-demo` の固定コマンドは[撤去済み](../../../2026-11/30/20261130T093433Z-remove-staging-fixed-task.md)。通常Runnerの一般Task受領は、[ADR 0003](../../../../../decisions/0003-local-runner-safety-boundary.md) と [AWOP-05-11](../../../../05-local-runner/tickets/AWOP-05-11-production-task-transport.md) に定める安全条件が未成立のため無効。

## Follow-up

- 現行Stagingと署名済みRunnerで、受領、Lease照会、結果返送、取消し、再接続を実行できる許可済みの検証経路は確保できていない。
