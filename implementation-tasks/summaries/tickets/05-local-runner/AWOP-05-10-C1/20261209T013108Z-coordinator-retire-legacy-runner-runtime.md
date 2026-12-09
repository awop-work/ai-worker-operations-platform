# AWOP-05-10-C1 旧Node Runnerの撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-09T01:31:08Z

## 実行結果

候補tree `f684cc45a4698bf553e27154fd5b2c5fc2525df1` から旧Node Runner本体、起動・更新・解除、旧配布処理と専用試験を削除した。旧App入口を先に外した候補から、旧手順書を含む330ファイルを削除した。CIはRustのworkspace試験、配布物検証、現行のTypeScript解析器とSwift画面・macOS境界の試験を実行する。

## 変更Path

- `src/`、`tests/`、`native/keychain-bridge.ts`、`packaging/release.ts`、`distribution/manifest.ts`
- `package.json`、`tsconfig.json`、`.github/workflows/ci.yml`、`README.md`、`docs/dev/`
- `crates/awop-runner/src/installation/mod.rs`

## 検証

- 現行TypeScript解析器の型検査と、残した試験のコンパイルが成功。CIのYAMLと試験収集先、旧Node実装への参照を確認した。
- LaunchAgent操作は旧版にあった5秒上限と出力上限をRustに移した。変更箇所のRust試験3件とRust整形検査が成功した。応答が途切れたときは問い合わせ用の子プロセスを回収し、サービス操作の結果は不明として扱う。
- `git diff --cached --check 5375901` が成功した。新しいindexに統合パッチを適用すると同じtreeになった。パッチのSHA-256は `3fbf522804ac4962a7bba7f40821f2b61ce5e0a6ce2406556439e190ee2d2470`。

## Findings

- 旧導入テストで扱っていた同じLaunchAgentラベルの競合とbootstrap応答消失時の所有確認には追加照合が残る。既存の試験コードは配布済み版のGit履歴から参照できる。正式Releaseと実機での動作は今回未検証。

## Follow-up

- LaunchAgentの未確認条件をRustの既存更新処理と照合し、候補の統合後に必須CIを実行する。
