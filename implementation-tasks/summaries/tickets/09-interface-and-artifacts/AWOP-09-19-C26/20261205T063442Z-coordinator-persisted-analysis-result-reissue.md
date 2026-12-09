# AWOP-09-19-C26 保存済み初期解析結果の再送

- Worker: coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T06:34:42Z

## 実行結果

[Workerの報告](20261205T063238Z-slot-2-attempt-06.md)

同じ復元世代で新しいセッションに同じ命令が発行された場合の保存済み結果の再送を受け入れた。通常の解析処理を通す模擬試験で、応答を失った場合も同じ結果とダイジェストを再送し、解析や草案送信を繰り返さないことを確認した。

認証済みの受領経路は、登録、Repository Binding、Session、復元世代を照合したうえで同じ結果処理を呼ぶ。そこで紐付け、ダイジェスト、セッション、復元世代の不一致と、結果のない `STARTED` を検査した。いずれも保存済み結果を通知せず、解析を再実行しない。

## 変更Path

- `crates/awop-runner/src/analysis/transport.rs`
- `crates/awop-runner/src/runtime/initial_analysis.rs`

## 検証

- 関連するローカル4試験と `git diff --check` が通った。

## Findings

- 保存済み結果の再送と、結果がない中断記録の拒否を確認した。

## Follow-up

通常起動が使うプロセス停止確認には未対応の部分が残る。署名済み配布版での検証は未実施。
