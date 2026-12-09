# AWOP-05-10-C0 旧Runner配布ツールの撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-08T18:21:18Z

## 実行結果

Runner 0.2.7の配布元 `5375901` に従来のRust配布・起動差分を含め、候補tree `85e9de1470ae0360dcf5116e8f0f085a94ccb595` を作成した。旧TypeScriptのApp・DMG構築、DMG取付検証、署名・公証CLI、参照元のない配布状態と検証器を撤去した。旧接続のProtocol互換型も利用元がないため削除した。現行の配布ワークフローはRustを使用する。

## 変更Path

- `packaging/release.ts`、`distribution/local-state.ts`、`distribution/verifier.ts`、`src/transport/transport-session-protocol-compatibility.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`、`tests/unit/awop-05-10-c0-distribution-signing.test.ts`、`tests/unit/awop-05-10-r7-dmg-distribution.test.ts`、`tests/unit/runner-release-entrypoint.test.ts`
- `xtask/src/assemble.rs`、`xtask/src/dmg.rs`、`docs/dev/runner-distribution.md`

## 検証

- `tsc -p tsconfig.test.json` と変更対象の `node --test` が成功。プロファイルの境界、署名メタデータ、配布物の入口を含む13件。
- Rustの整形検査が成功。`awop-runner-xtask` 5件、`awop-runner-release` 10件が成功。Info.plistのアイコン、DMGの取付後の検証失敗、取り外しが確定しないときの公開拒否を確認した。
- 基準配布元からの `git diff --cached --check` が成功。統合候補パッチのSHA-256は `442331bd651476b5ab1e8558419dfdc66c6589fd9fdf2f2b2fa11cd1a0ae5a27`。

## Findings

- 旧インストール試験が使うAppの準備と署名メタデータの読取は当該試験とともに残っている。TypeScript静的解析器とSwift Hostは現行の配布物に含まれる。
- 実Developer ID署名、公証、GitHubの配布ワークフローは未実行。

## Follow-up

- インストール・解除の旧試験が使うヘルパーを、Rustへの試験移行後に削除する。
