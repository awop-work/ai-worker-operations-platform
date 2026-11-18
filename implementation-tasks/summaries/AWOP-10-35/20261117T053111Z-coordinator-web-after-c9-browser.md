# Map承認修正後のブラウザ検証

- Worker: coordinator
- Outcome: local browser validation passed; acceptance pending
- Execution Repository: web、protocol
- Updated At: 2026-11-17T05:31:11Z

## 実施結果

- 現行Web入力と一致する隔離コピー、専用のChromeプロファイル、ローカル模擬データで既存ブラウザ検証を実行した。画面遷移、設定、Map、承認者でない利用者の送信拒否、キーボード操作、表示幅の各確認が成功した。
- 同じ入力の追加確認では、Map承認の差し戻し項目が不足している間は送信できず、必要項目を入力すると期待するbodyが模擬APIへ1回送られ、成功後に画面が閉じることを実ブラウザで確認した。追加確認用コードのSHA-256は `4376b462e1824addd1a7134bdd686bfe0a093875e4d22c401e76bad0f1d7b627`。
- ブラウザ検証前後に、製品src、public、packageとTypeScript設定が実Repositoryと一致した。元の現行入力の結合SHA-256は `8e2d1ebfdc111b6580d6d03f75668dfde08578f54fdd203f5efe80ee0c831172`。ハーネスでは隔離コピーの開発用API転送を無効にし、外部向け通信とリンク移動を防いだ。

## 留保

- 模擬APIを使ったローカルブラウザ確認であり、実サーバー・Hosted CI・正式受入の成功を意味しない。
