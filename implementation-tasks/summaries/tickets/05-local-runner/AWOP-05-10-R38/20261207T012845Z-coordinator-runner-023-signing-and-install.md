# AWOP-05-10-R38 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `runner-023-signing-and-install`
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-07T01:28:45Z

## 実行結果

Runner PR #71のCIを確認し、`db5df688` へマージした。マージ済みのソースと一致する0.2.3を、このMacで署名してAppとDMGを公証した。認証済みの既存登録を引き継いでインストールとFinderのAppを更新し、0.2.2を保持した。

## 変更Path

- Runner PR #71。Rust RuntimeとRelease Manifestの固定Protocolは `c0fc610`。
- 署名済み配布物 `awop-runner-0.2.3-darwin-arm64.dmg`。SHA-256は `3f25dee3fbd1ffe0f7ec6f681a7775331d0df2b5b67cdcb691041120de52eecb`。

## 検証

- GitHub Actions `47722454079` 成功。マージ後のツリーとビルドに使ったツリーの一致を確認した。
- 未署名配布物の検証、AppとDMGの署名・公証チケット、DMGのSHA-256、Finderコピーとインストール済み版の照合が成功した。
- 更新前後のRunner IDと登録ファイルの内容が一致した。LaunchAgentは起動中。

## Findings

- インストールの結果を確認した。Stagingの受付通知、依頼の受領と結果返送はControl Plane更新後に確認する。

## Follow-up

- Stagingで新しいControl Planeと接続し、既存の読み取り専用依頼の進行を確認する。
