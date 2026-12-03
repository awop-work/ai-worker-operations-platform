# 受領失敗と再試行の単体検証

- Worker: coordinator
- Outcome: targeted validation passed; acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T05:33:56Z

## 実施結果

- 旧受領テストからの移行先となる現行単体テストを、隔離コピーとNode.js 24.22.3で実行した。13 pass、fail／skip／cancel／todo 0。
- stale権限・状態、outbox失敗時のロールバック、デッドロック後の再試行、重複受領の再送と無効化済み受領を含む。テストファイルのSHA-256は実行コピーと現行がともに `6cf19a0b7387f14a832f358e8d3ca93192009c36907818be52565932d7f76a71`。
- 実行コピーと現行製品入力の対応は、同日のDB検証時に確認した。単体テストは実DBテストとは区別する。

## 留保

- 旧DBテストの全動作をこの単体テストだけで証明したものではない。関連するadmissionとchildの実DB検証は別記録にある。
