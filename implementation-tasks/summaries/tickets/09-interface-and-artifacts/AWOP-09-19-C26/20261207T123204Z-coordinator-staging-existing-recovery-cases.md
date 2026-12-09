# AWOP-09-19-C26 実行Summary

- Worker: `coordinator`
- Attempt: Stagingの既存データでの停止・復旧ケース照合
- Outcome: `partial`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-07T12:32:04Z

## 実行結果

Stagingの `awop-demo` について、一般Task、Execution、Finalizer命令、初期解析の割当・草案は各0件だった。このMacのRunner 0.2.5にも、Task Checkpoint、Operation Journal、初期解析の認可保留の記録はなかった。現状のデータから復旧・停止を観測できる処理は見つからなかった。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md` に確認結果を追記した。

## 検証

- 既存SSHでStaging上のControl Plane `80a6048` のサービス稼働を確認し、対象Projectの件数だけを読み取り専用のPostgreSQLトランザクションで取得した。現在の復元世代のFinalizer命令も0件だった。
- 署名済み0.2.5のソース `ac3e22e8` が呼ぶFinalizer復旧と初期解析結果のEndpointは、稼働中Control Plane `80a6048` に登録されている。稼働版と検証ブランチ `52dbf82` の比較で、その二つの処理には差分がなかった。
- このMacの状態ディレクトリで対象3ファイルの有無だけを確認した。会話用のJournalとは区別した。

## Findings

- 欠けているのは復旧・停止の対象データで、配布先のEndpoint自体は存在する。旧の結果を再送したり新規依頼を発行したりしていない。既知の専用DB・HTTPSでの回帰は別記録に保持する。

## Follow-up

- 正規の対象処理が成立した時点で、同じ操作を繰り返さずに確定するFinalizer再接続と、実行中の初期解析からの停止通知を検証する。一般Taskは既存の安全境界と受入条件を適用する。
