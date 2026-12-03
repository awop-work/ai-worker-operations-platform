# 取消C0・C1・C2のDBグループ検証

- Worker: coordinator
- Outcome: grouped local validation passed; acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T05:57:10Z

## 実施結果

- scheduled／manual product gateが指定するCancel C0・C1・C2のコンパイル済み3ファイルを、同じ新規PostgreSQL 16でCIと同じNodeの既定並列設定で実行した。11 pass、fail／skip／cancel／todo 0、共有TAP guard成功。
- 既に個別に成功したテストをグループで実行し、同時実行時のfixture干渉も確認した。DBは専用に作成・移行し、所有ラベルを確認して終了した。既存DBは使用していない。
- 使用したコンパイル済みファイルは、実際のControl Planeテストビルドとimport書換えを通過した隔離コピーの生成物。実行時のControl Plane入力は現行と `2f6e220a03e3ae0b0ce6e9e331d470e53f29ba107f4a4bf7f48c85f80245a878`、Protocolは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。

## 留保

- これは同じテスト群のローカル実行であり、GitHub ActionsのJobそのものやHosted CI速度の確認ではない。新規移行済みDBを使用し、CI ActionのDB reset工程を再実行したものではない。全Criticalと正式受入は別途確認する。
