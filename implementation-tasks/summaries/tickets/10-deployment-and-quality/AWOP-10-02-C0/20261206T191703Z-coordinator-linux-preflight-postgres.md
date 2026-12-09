# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: Linux配布前検査と隔離PostgreSQLの結合確認
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T19:17:03Z

## 実行結果

Stagingと本番の `preflight.sh` と `remote-preflight.sh` を既存の配布試験から呼んだ。SSHとVPSのサービス設定を模擬し、転送したLinux amd64版の `awop-db` をBookwormで非root実行した。マニフェストにはControl Plane `7712161` の実移行ファイル80件を使用した。データベースは既存ローカルPostgreSQL内の試験専用DBを使った。

両環境の配布前検査で、空DBは80件、先行分適用済みと既知のロールバックは各79件、適用完了は0件を保留として記録した。履歴のない既存DB、飛び番、未知のロールバック、未完了履歴は `migration-preflight` で拒否した。配布前の全ケースでマイグレーション適用やサービス停止は発生しなかった。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 両環境の配布前検査から実バイナリを呼び、同じ隔離DBの8ケースを順に確認した。全ケースで想定どおり。入力を受け取る時点でバイナリが0750、マニフェストが0640であることも照合した。
- LinuxバイナリのSHA-256は `721d2f1ddaf827de278fc12ff46c75737f2faf9ad0ec05a185d9e55fc9bfca44`。既存のBookwormイメージを使い、各試験コンテナ・専用DB・ロールを終了時に片付けた。
- 既存SSHを使い、共有Stagingの配布IDと稼働状態のみを読み取った。Control Plane `control-plane-7712161c38fd-46721da375bd8e4c`、Web `web-b6fecf20b1d0-330ea16b43612fe8` が稼働中。

## Findings

- [前回受入](20261206T190518Z-coordinator-rust-preflight-acceptance.md)の模擬バイナリ試験に加えて、チェックサムで照合した実ELFからPostgreSQLを読む経路を確認した。
- Stagingに稼働しているControl Planeには今回の受入候補は反映されていない。SSHによる参照は配布の検証に含めない。

## Follow-up

- 対応するControl Planeと中央の候補をStagingに反映し、実際の事前検査から配布完了までの記録を照合する。
