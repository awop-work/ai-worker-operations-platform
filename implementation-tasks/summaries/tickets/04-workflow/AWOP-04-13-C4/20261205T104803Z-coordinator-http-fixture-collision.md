# AWOP-04-13-C4 HTTP競合試験の準備と初回実行

- Worker: coordinator
- Attempt: 改訂8の実行検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T10:48:03Z

## 実行結果

Workerが認証済みRunnerのHTTP経路に競合試験を追加した。初回実行はテスト用認証値の重複で止まり、競合の2ケースは未確認。[Worker報告](20261205T104135Z-slot-1-attempt-07.md)

## 検証

- 既存のローカルPostgreSQLに試験専用DBを用意し、通常のRust移行コマンドで80件を適用した。同じDBで既存の認証付きHTTP統合試験が1件成功した。
- 新規試験はコンパイルされ、指定名で1件実行された。認証用の合成データを登録する段階で、既存試験と同じダイジェストになる値を使い、PostgreSQLの一意制約により拒否された。
- 2ケースのリポジトリ識別子も同一だった。有効なリポジトリの識別子は、プロジェクトをまたいで一意である。ケースごとに異なる合成値を指定する必要がある。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## Follow-up

認証用の合成データとリポジトリ識別子を各ケースで固有にする。専用DBを確認してから、先行処理が確定する場合と取り消される場合を同じDBで実行する。
