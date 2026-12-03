# 会話入力の安全判定整理

- Runnerの`src/runtime/runner-conversation.ts`で、scannerの単純な許可・拒否値とrecord形式の拒否理由を明確に分けた。未知の値や検査失敗は拒否し、危険な結果を安全指定より優先する従来の挙動を維持した。
- `tests/unit/awop-09-21-c3-runner-conversation.test.ts`に許可・拒否・矛盾する結果、未知の値、例外と変更されるprototypeの検査を追加し、変更前の判定と一致することを確認した。関連する会話、Host、TransportのUnit 37件が成功し、skipはない。
- 対象を含むテストTypeScriptコンパイルが成功し、反映後に対象2ファイルの一致と`git diff --check`を確認した。Browserや実環境の検証は最終段階に残る。
