# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 実Codex初期化と停止確認の切り分け
- Outcome: partial
- Execution Repository: runner、spec
- Updated At: 2026-12-07T07:06:26Z

## 実行結果

試験専用の空のホームで実Codex 0.174.0を起動した。Runnerのプロセス監視を通してApp Serverが初期化に応答し、停止要求後に起動した親プロセスを回収できた。停止を確定する根拠が足りず、Runnerは `RELEASE_BLOCKER` を返した。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`
- Runnerの製品コードは変更なし。

## 検証

- macOS上で、実アカウントのホームとすべての通信を遮断した隔離環境を使った。標準入出力の初期化、停止要求、親プロセスの回収を同じ試験で確認した。対象1件が成功した。
- 通信を合成サーバーの1ポートだけに限定した別の `codex exec` 試験では、`thread/start` で管理設定の同期に失敗し、モデル要求は0件だった。合成サーバー以外のポートと実ホームへのアクセスは拒否された。

## Findings

- App Serverの初期化と親プロセスの回収は実バイナリで確認できた。子孫を含む停止を証明できない場合の停止保留も維持された。
- 初期解析の解析開始後にRunnerが実Codexを停止する経路と、署名済みRunnerでの再起動後の結果通知は未確認。

## Follow-up

- 許可された管理設定の下で、対象の署名済みRunnerから実解析を開始し、停止と再接続後の結果を照合する。
