# Runner署名とKeychain権限の判定

- Provisioning Profileの解析結果と、App／Bridgeの本人情報・Developer ID署名・Keychain権限・追加署名の照合を整理した。失敗を複数のError生成に分散せず、検証結果から各境界で組み込みErrorを返す。
- 変更前後の2,048通りで判定と入力の読取順を比較した。署名・Profileの既存テストを変更前後で実行し、型検査と差分の形式検査も成功した。実際の署名・Native検証は横断確認時に行う。
