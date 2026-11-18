# 停止確認の結果整理

- 停止確認の不正入力を例外の送出と捕捉で伝える中継を除き、確認できない場合は結果値で返す形に統一した。Lease解放、Runner結果とCheckpointの各利用側を更新し、停止確認が不完全な場合は引き続き解放しない。
- Control Planeの未使用importとテスト内の未使用値も削除した。既存のexportは維持した。
- 現行Protocolを一時依存として用いた隔離環境で、対象Lint、Control Planeテスト用の型検査とビルドが成功し、Lease、Safety、Runner Transport、Checkpointの関連テスト57件が成功した。反映後のファイル一致と差分の空白検査を確認した。
- 独自エラーを使う別の処理、横断最終検証と正式受入は未完了。Commit、Push、公開、Deployは行っていない。
