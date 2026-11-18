# Runner起動時の中継削除

- Runnerの起動処理と既存テストから、Task ingressへの中継関数を除き、実装を直接呼ぶようにした。手動統合確認のGit portについても不要な中継を削除した。
- Control Planeの結合テスト用Runnerは、Runnerの実装元を直接参照するように合わせた。認証、Journal、失敗時の動作は変更していない。
- Runner製品と現行テスト入力の型検査、Control Planeの対象fixtureの型検査・Lint、対象Unit 9件、両Repositoryの差分チェックは成功。Runner実行物の直接参照も確認した。実DB・実Gitなどの横断検証は最終段階に残る。
