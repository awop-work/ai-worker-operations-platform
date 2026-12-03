# Cancel／WAITINGの単体検証

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T19:26:42Z

## 実施結果

- 現行Cancel C0／C2の単体テスト2ファイルは18 pass、fail／skip 0。
- 現行WAITING／R4の単体テスト2ファイルは26 pass、fail／skip 0。
- Node.js 24.22.1と既存Jitiを使用し、外部接続やDB操作を行っていない。Cancelの最初の実行はalias解決設定を指定していなかったためテスト開始前に2ファイルが読み込めず失敗した。設定を指定して再実行し、上記18件が成功した。
- Cancel C0／C2の単体ファイルSHA-256は順に046ce9ed3387efdeb438258a09d454d8ce2bad0fd7ec12cb9a33ba00267b894e、0180a754db7cfe5a6f4c01b33ab90fa0797d04845dfdd30cf3eb0b371e7aef23。実行前後で一致した。
- WAITING／R4の単体ファイルSHA-256は順にbe62498a8182e8899c52a1fe86da00ec1e34e4939cd31e7f7a1906d574563600、cc5ca95593cd8e8f175cc1fda01e186ea2ad3a5320da645d0ad16950de1911a6。WAITINGのSHAは実行前後で一致した。

## 残る作業

- これらの実行をCoordinatorの検証として受入根拠に反映する。Workerや独立レビュー担当者が実行したとは扱わない。
