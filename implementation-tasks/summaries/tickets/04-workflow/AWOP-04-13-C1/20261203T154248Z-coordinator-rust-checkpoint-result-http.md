# AWOP-04-13-C1 通常Checkpoint結果の公開API結合試験

- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T15:42:48Z

## 実行結果

認証付き `POST /api/runner/v1/messages` に、発行済みの通常Checkpoint命令に対応する結果と受領証を送る結合試験を追加した。同期処理と永続キュー処理の両方で、確定済みの元命令を参照するCheckpointがVERIFIEDとなり、証拠がCONFIRMEDになり、Leaseが解放された。キュー経由では、初回の応答時点でLeaseが保持され、処理ワーカーを動かしてから保存と解放が成立した。

同一結果の再送は204で、保存内容を変更した再送は409となった。結果は1件のまま保持された。

## 検証

- Control Plane `3dc0c73` の作業ツリー。既存ローカルPostgreSQLの一時DBに80件のMigrationを適用し、照合した。
- 既存のライブラリ結合試験1件で、保存処理と公開ルートの同期／キューの両経路を確認し、失敗・skipは0件。試験は実DBとアプリ内のHTTPルーターを使用した。一時DBの削除を確認した。
- `git diff --check` 成功。

## Follow-up

正規配布のRust Runnerから、停止済みCheckpointを指定した再開と新Executionへの移行まで確認する。
