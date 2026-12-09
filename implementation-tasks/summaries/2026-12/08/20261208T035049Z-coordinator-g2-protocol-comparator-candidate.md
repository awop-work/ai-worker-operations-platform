# G2 旧Protocol比較器の撤去候補

- Worker: Coordinator
- Attempt: 固定版取得を外し、現行パッケージだけで契約を検証
- Outcome: `completed`
- Execution Repository: `protocol`、`spec`
- Updated At: 2026-12-08T03:50:49Z

## 実行結果

Protocolの配布依存 `c0fc610` の隔離コピーで、旧 `11c5bc6` の取得・ビルドと実行分岐を外した。現行パッケージの公開入口から共通fixtureを検証し、共有の期待値でRunnerとBrowserの意味検証を続ける。契約の生成、Rustの適合試験、アプリが所有する6件の区分を維持した。

## 変更Path

- `spec` の `docs/migrations/rust/feature-inventory.md`
- Protocolの候補は `.github/workflows/ci.yml`、`conformance/v1/{compare-common.mts,verify-common.mts,manifest.json}`、`spec/contract-inventory.md`、`tools/contracts/{README.md,tsconfig.check.json,verify-typescript.mts}` の8パス。登録作業ツリーへの適用は保留。

## 検証

- `cargo +stable run -p xtask --locked --offline -- contracts verify --scope all` が成功。Rustの通常試験42件、共有fixture試験2件、別工程で実行するProject削除の両言語往復1件が通った。TypeScriptの型検査と、共通35件、Runner・Browserの意味41件、構造25件、fixtureファイル6本の整合検査も成功した。
- Schemaから再生成したRustの38ファイルとTypeScriptの4ファイルが一致した。契約revisionの検査と `npm pack --dry-run --ignore-scripts --offline` が成功し、公開入口14件と参照先27ファイルが配布対象に含まれた。パッケージの公開定義は候補の基準コミットと一致した。
- 差分のSHA-256は `7ff3ff8c2488555cb1a1088c1d106843d8ae4837c04d65c6fb438524bda7e267`。基準コピーと登録Protocolリポジトリに対する `git apply --check`、候補に対する逆方向の確認が成功した。

## Findings

- 旧版と現行版の直接比較は候補から外した。共通fixtureが持つUTF-8、Digest、公開エラー、結果の検査と、現行両言語の回帰は維持した。実GitHub CIは未実行。 [撤去前の照合](../07/20261207T223341Z-review-g2-protocol-retirement-c0fc610-slot-1-attempt-02.md)

## Follow-up

- G1受入後に候補の適用を判断し、Protocol CIで残した契約検証が実行されることを確認する。
