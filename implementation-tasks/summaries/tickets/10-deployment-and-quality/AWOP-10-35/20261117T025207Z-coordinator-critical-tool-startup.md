# Critical DB用ツールの起動確認

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T02:52:07Z

## 実施結果

- 現行のCritical DB用Demo設定を隔離コピーでコンパイルし、既存のimport変換を実行した。既に隔離コピーで生成したDB resetツールと合わせ、2つの生成ファイルが起動できることを確認した。
- DB接続設定を与えずに起動したところ、Demoは必要なDemo DB設定がない旨、resetは必要なテストDB設定がない旨をそれぞれ返して終了した。DBへの接続やresetは行っていない。
- Demo設定のSHA-256は `db5fa5c2f6c7999f1c67474d2cafc73b62155c0366f8fe7ab41c9026cac45ca6`、Demo Sourceは `3370a07e31936ce4816a6138883dc4f09ce0f7c72940c955e508666f569af77a` で、隔離コピーと現行ファイルが一致した。

## 残る作業

- これは生成物の起動と設定不足時の拒否の確認であり、Demo fixtureの実DBテストや全Critical Gateの成功ではない。未実行範囲と正式受入を別途確認する。
