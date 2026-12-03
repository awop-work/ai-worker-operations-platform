# Verification Snapshot 保存処理のエラー整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: control-plane

## 変更

Verification Snapshot 保存処理で利用していなかった独自エラー型と識別用の登録を除き、標準の Error から失敗理由を直接返す。DBプロバイダーの例外を固定メッセージに変換し、入力・所属・保存済み状態による拒否と区別する。トランザクション中の失敗は元の処理を中断し、ロールバックされる。

## 検証

- 関連型検査、ESLint、差分検査が成功した。
- Snapshot、Finalizer、Transportなどの関連テスト171件が成功した。Snapshotの状態・Project所属・期待Versionを組み合わせた変更前後540通りの結果と確定／ロールバックの順序を照合した。
- DB側の失敗、例外を返す読み取り値、コミット失敗が内部情報を出さずに失敗することを確認した。
- 実DBによる最終検証は横断検証時にまとめて実施する。
