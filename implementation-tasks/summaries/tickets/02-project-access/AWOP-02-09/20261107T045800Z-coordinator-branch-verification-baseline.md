# Repository基準Branch確認の整理前確認

- Task: AWOP-02-09
- Worker: Coordinator
- Outcome: 調査と変更前の対象テスト
- Execution Repository: control-plane
- Updated At: 2026-11-07T04:58:00Z

基準Branchの確認処理は、想定内の失敗を情報付きErrorで送出し、Project設定APIがそのcodeで応答を分けている。認証・認可、検証後の登録順、失敗時の非登録と応答分類を維持して、確認結果を直接返す形に整理する。

既存の偽FetchとProject設定APIの対象Unit Testをまとめて実行し、dot表示51件、終了コード0を確認した。実GitHubへ接続していない。専用DBを使う登録Integrationは最終の一括検証で確認する。

候補の型検査で、サーバー構成の既存テストも同じ内部戻り値を受け取ることを確認した。変更前の該当テスト1件は成功し、トークンの読み直しと応答への非露出を検証した。このテストも変更対象に含める。

変更前SHA-256:

- `github-branch-verification.ts`: `cbc6a15db2e278d8e801e49d644d0de5a17fffc389439ff0fd05dadb8a49fb28`
- Project設定の`route-implementation.ts`: `bb401bc8c805716ca6af83b6a1967b32b4a5b19c32343df019aecb313e7bc823`
- `awop-repository-branch-verification.test.ts`: `9f5808f85b85d69b57bbfe60f7630052ec920ee054c09a7b22a0f03a30856ff2`
- `awop-09-19-c5-automation-settings-api.test.ts`: `261b8aaeb260b5d24d08d9fe40881e6b26767efbff372d1e4afe4e38505a0f9d`
- `awop-02-01-auth-server-production-runtime.test.ts`: `b2ec991b0bf217accaa8627b6da2f6a0672052fa0e8315e222acdb53bda21e17`
