# Repository登録経路の変更前後比較

- Task: AWOP-02-09
- Worker: Coordinator
- Outcome: 一時環境での比較。製品Repositoryには未反映。
- Execution Repository: control-plane
- Updated At: 2026-11-07T05:53:24Z

変更前と候補のそれぞれで、実際のSettings route、Branch検証、Repository所有権処理を接続した。同じメモリ上のTransaction fixtureと偽の通信応答を使い、Branchなし、Repositoryへアクセス不可、通信先の制限、登録成功、CSRF拒否、認可拒否の6パターンを確認した。両方とも1テスト成功、失敗・skipなし。成功時はBranch、SHA、登録と監査記録を確認し、失敗時は登録と監査記録が増えないことを確認した。CSRF・認可拒否時は通信確認も行われなかった。

候補の差分SHA-256は`71bbfc6129d0ea0d665b4cb6450bde4f79699555912f59b9b79ec57167ea8826`。両方で使った一時検証コードのSHA-256は`1e5ff2100e8663ce0a08e9fcfd8f5380aa3342864a1b37b85d242d7477e2a892`。候補と一時検証コードを含むControl Planeテストの型検査も成功した。この比較はPostgreSQLやBrowserの検証ではない。両者の最終確認は別途必要。
