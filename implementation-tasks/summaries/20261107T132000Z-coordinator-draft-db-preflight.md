# Draft最終DB検証の設定確認

- Worker: Coordinator
- Outcome: 設定と手順の事前確認。DB接続・検証は未実施。
- Execution Repository: control-plane

最終検証手順で使う設定が、loopbackの専用`awop_test`を指していることを値を出力せず確認した。必要な2つのIntegrationテストと実行依存が存在し、手順コードの型検査も成功した。DBへの接続やschema作成は行っていない。

この手順は自分で作成した一時schemaだけを使用・除去し、テストとcleanupの両方が成功したときだけ成功を出力する。現行手順のSHA-256は`1a571d6432680d7733da3f7d5d261c3c99526cd77fe6e4de8259550e5422a7eb`。実行は変更後の最終検証に残す。
