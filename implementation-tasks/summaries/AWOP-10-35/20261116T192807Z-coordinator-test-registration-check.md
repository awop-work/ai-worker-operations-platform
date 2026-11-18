# 現行テスト登録の確認

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T19:28:07Z

## 検証結果

- 現行のTypeScriptテスト設定で入力一覧を取得し、WAITING、R4、Cancel C0／C2、Browser actor contextの5ファイルがそれぞれ1回ずつ含まれることを確認した。出力ファイルは生成していない。
- 現行のテスト収集・Database Gate除外の単体テストは11 pass、fail／skip 0。空の収集結果や不正なGate指定で失敗するケースを含む。
- 現行PR Criticalのローカル設定にはWAITINGとR4があり、定期・手動のDatabase GateにはWAITINGのコンパイル済みファイルがある。共有Gateは対象ファイルの存在、実行結果、空でないTAP、TAP guardを確認する。
- 使用した現行のテスト設定SHA-256は503c686392814096b746c7ba1b822705741280153e08f79c9bd8542bca5ceb38、CI設定SHA-256は3670bd0056f3d831c99db77dbbd3362227749d1ad615cfa1a196af5ea9dd9862。
- これはローカルの設定とテストの確認であり、GitHub Actions上の成功や速度の計測ではない。
