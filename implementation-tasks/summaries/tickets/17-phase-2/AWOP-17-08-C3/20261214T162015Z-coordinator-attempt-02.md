# AWOP-17-08-C3 実行Summary

- Worker: coordinator
- Attempt: 手動記録／Mac専用試験の分離とLinux ARM64の共通試験
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-14T16:20:15Z

## 実行結果

[Runner #81](https://github.com/awop-work/awop-runner/pull/81) の `7b9e85c9c` で、Linuxの共通試験とMac専用試験を分けた。製品の起動処理と監視処理は変更していない。

## 変更Path

- `crates/awop-runner/src/` の `runtime`、`repository`、`analysis`、`workflow` にある[対象10ファイル](../../../../17-phase-2/tickets/AWOP-17-08-C3.md#write-scope)の試験部分。

## 検証

- Mac専用の起動処理を参照する試験を分けた後、Linux ARM64でプロセス監視を前提にした7件が失敗した。共通の入力を保ち、OSに応じて実際の監視結果を検査した。
- Debian Bookwormの隔離ARM64環境で共通単体試験227件とCLI試験3件が合格した。親から別プロセスで呼ぶ1件は通常の集計では除外されるが、子プロセスでの合格を別に確認した。
- Macの単体試験一覧は変更前後で同じ390件。セキュリティ試験11件、整形、差分検査と更新後のCIが合格した。

## Findings

Linuxでプロセス群の停止を確認できない場合は処理を拒否する。LinuxでMacのプロセス監視が利用できることを前提にしない。通信先と登録保護の結合確認は[前回の記録](./20261214T150132Z-coordinator-attempt-01.md)に記載した。

## Follow-up

Mac版アプリ未導入機での起動・TLSと一般タスクの送受信は別の受け入れで確認する。AMD64はビルドとCPU照合まで。
