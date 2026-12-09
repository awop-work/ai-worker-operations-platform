# AWOP-09-21-C12-D1 実行Summary

- Worker: `coordinator`
- Attempt: Stagingの現行組合せでCLI通知を読み取り照合
- Outcome: `completed`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-08T00:20:03Z

## 実行結果

MacでRunner 0.2.6のRust本体が稼働していることを確認した。StagingのControl Plane `ecd2b5c7` では、対象Runnerの接続中セッションにCodexの利用可否 `AVAILABLE` が1件保存されていた。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- LaunchAgentのPIDが指す実行ファイルを、導入済みマニフェストの `awop-runner-runtime` と照合した。Protocolは `c0fc610`。稼働中のRust本体と署名前の同ファイルで、実データを持つMach-Oセクション14件のSHA-256が一致した。[ビルド元とCIの記録](./20261207T154918Z-coordinator-runner-026-main.md)
- StagingのDBを読み取り専用で集計した。 `awop-demo` の接続中Runnerは1台、現セッションのCodex利用可否は1件、一般Task、未完了Execution、有効Lease、Finalizer命令はそれぞれ0件。初期解析の既存1件は `REVOKED`、結果 `ANALYSIS_FAILED` のままだった。

## Follow-up

- 一般TaskとFinalizerの実機確認に使える操作が発生した時点で検証する。Codexの実行中停止には、意味提案を開始できる解析対象が必要。
