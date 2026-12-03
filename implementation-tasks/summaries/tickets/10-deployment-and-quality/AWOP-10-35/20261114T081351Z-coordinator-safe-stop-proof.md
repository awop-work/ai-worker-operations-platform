# 停止確認の識別情報整理

- 停止確認に含まれるProject、Task、Command、Execution、Sessionと世代の検証を、内部例外の送出ではなく結果値で扱う形にした。数値の検証を共有し、Lease解放とExecution検証では従来どおり不正な確認を拒否する。
- 現行Protocolを一時依存とする隔離環境で、Control Planeテスト用型検査、対象Lint、Lease・Safety・Runner Transport・Checkpointの関連テスト58件が成功した。対象ファイルの反映後一致と差分の空白検査を確認した。
- 最終Snapshotでの実DB検証、独自エラーを使う別の処理、および正式受入は未完了。Commit、Push、公開、Deployは行っていない。
