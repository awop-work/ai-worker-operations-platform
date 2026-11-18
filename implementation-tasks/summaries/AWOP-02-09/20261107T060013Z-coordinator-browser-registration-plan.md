# Repository登録のBrowser確認準備

- Task: AWOP-02-09
- Worker: Coordinator
- Outcome: 検証準備。Browserは未実行。
- Execution Repository: web / protocol
- Updated At: 2026-11-07T06:00:13Z

現行のBrowser smokeはSettings画面と権限を確認するが、Repository登録フォームは送信しない。一時環境の既存smokeに、登録成功、基準Branchなし、Branch確認不可の画面操作を追加した。送信URLとCSRF headerの有無も確認する。通信応答はBrowser内の固定fixtureであり、Control PlaneやPostgreSQLの検証ではない。

Protocolの一時Buildと、追加後のBrowser検証コードを含むTypeScript型検査は成功した。外部接続を拒否する既存の検証用設定を保持し、Browserを起動せず実行を最終確認へ残した。検証コードSHA-256は`60413b6c2beb4b74d7ae75734379e6683c681970ce211de24fca04bfa330d3fa`。実行時は対象Sourceが準備時から変わっていないことを照合する。
