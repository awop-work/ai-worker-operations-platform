# AWOP-10-02-C1 移行検査と復旧判定の試験をRust CLIへ移行

- Worker: coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T03:39:03Z

## 実行結果

既存の移行検査と旧アプリ互換性検査のCLI試験を、現在運用で呼ぶRust実行ファイルへ切り替えた。復旧方針とバックアップ要件はJSONを標準入力で読み取るRust側の試験に移し、試験からだけ参照されていた旧TypeScriptの復旧方針を削除した。

## 変更Path

- `tools/awop-ops/tests/probe_cli.rs`
- `tools/awop-ops/tests/recovery_cli.rs`
- `tools/awop-ops/src/recovery.rs`
- `scripts/deployment/migration-verification.test.ts`
- `scripts/deployment/rollback-recovery-policy.test.ts`
- `scripts/deployment/rollback-recovery-policy.ts`（削除）

## 検証

- `tools/awop-ops/cargo test` は10件成功。移行と互換性のCLIで、明示設定、引数、接続先、既存アプリの環境変数を代用しないこと、接続情報を表示しないことを確認した。
- 復旧方針では、停止継続、アプリの切戻し、前進修正、復元を選ぶ条件と理由を確認した。バックアップの必須項目が欠ける場合は拒否した。
- `tsc -p tsconfig.deployment-tests.json` と、移行検査・復旧方針に残る試験24件が成功。`git diff --check` が成功。

## Findings

- [AWOP-10-02-C1](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C1-migration-upgrade-failure-tests.md)の旧TypeScript向け検査のうち、接続前に判断できる条件を移した。既存の旧アプリ互換Fixtureと配布スクリプトの検査は引き続き使う。

## Follow-up

- Rustの移行検査による実DBの前進移行、失敗時の後始末、旧アプリの書込みと、配布先での復旧結果はこの試験の確認範囲外。
