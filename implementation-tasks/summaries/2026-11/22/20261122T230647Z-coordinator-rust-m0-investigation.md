# Rust 移植 M0／P1 の調査

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-11-22T23:06:47Z

## 実行結果

登録済み5リポジトリの基準コミット、現行機能と契約の担当、移植時の互換性と検証を台帳に記録した。GitHub Actions で最後に確認できた Production／Staging の各成功版は、Release ID とアプリケーションのコミットを記録した。Protocol の生成・検証候補4ツールは、隔離環境で代表入力を使って実行した。

## 変更Path

- [基準コミットと配布結果](../../../../research/migrations/rust/baseline.json)
- [現行機能・契約の台帳](../../../../research/migrations/rust/feature-inventory.md)
- [互換性と検証](../../../../research/migrations/rust/compatibility-matrix.md)
- [契約生成の調査](../../../../research/migrations/rust/contract-probe.md)

## 検証

- Control Plane の固定コミットを TypeScript の構文木で再集計し、74ファイル・96操作が台帳と一致した。Protocol は公開入口12件、契約モジュール35件、Consumer固定版と main の契約ソース同一性を確認した。
- 隔離した macOS 環境で Rust と TS の型生成、検証器の8入力、Rust の format 設定と参照、シリアライズの差を確認した。製品のテストや依存設定は追加しなかった。

## Findings

- Specialist の [Control Plane／Web](20261122T165100Z-rust-m0-cp-web-slot-1-attempt-01.md)、[Runner](20261122T164733Z-rust-m0-runner-slot-1-attempt-01.md)、[Protocol](20261122T164728Z-rust-m0-protocol-slot-2-attempt-01.md) はそれぞれ部分報告。計画の作業定義と固定したソースを Coordinator が照合し、台帳の担当と公開入口を補完した。
- 生成型には安全整数の上限や null の保持を任せられない。標準の文字列長・JSON の並び順と、現行の JavaScript 実装との差も確認した。

## Follow-up

- M0 の受入には稼働中の CP／Web と導入済み Runner の版確認、Linux と macOS 両方の製品ツールチェーンの固定、各所有リポジトリの実装指示の確認が残る。
- P1 では全契約の参照・公開エラー・生成差分と Web バンドルの適合が未確認。P2 以降は未着手。
