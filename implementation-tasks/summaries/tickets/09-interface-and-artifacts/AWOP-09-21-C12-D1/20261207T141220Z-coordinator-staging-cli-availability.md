# AWOP-09-21-C12-D1 実行Summary

- Worker: `coordinator`
- Attempt: Stagingの初期解析開始条件の照合
- Outcome: `partial`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-07T14:12:20Z

## 実行結果

Stagingの `awop-demo` には初期解析の自動予約が1件あり、画面は開始待ちだった。基準コミット、現在のMap Root、対象リポジトリの実行許可、接続と準備完了はそろっていた。現在のRunnerセッションのCLI利用可否Reportは0件、解析割当と草案も各0件だった。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md` に確認結果を追記した。

## 検証

- このMacの署名済みRunner 0.2.5では `runtime-status` が稼働中・接続中・会話利用可能を返した。Stagingの既存SSHから読み取り専用トランザクションを使い、対象Runnerの未完了Execution、Lease、会話、Finalizer、他Projectの初期解析が各0件であることを確認した。
- Control Planeの配布版 `80a6048` は、現在のSessionと復元世代に一致するReportの `AVAILABLE` を自動初期解析の受付に使う。旧TypeScriptは通常起動と再接続時に既知の利用状態を報告する。配布済みRust Runner `ac3e22e8` には同じ通知を送る経路が見つからなかった。

## Follow-up

- 旧仕様の現行Sessionへの通知をRustに移植する。認証状態は既存の確認結果を使い、追加のProbeは起動しない。通知がStagingで受理された後、既存予約1件を使って停止と再接続を観測する。
