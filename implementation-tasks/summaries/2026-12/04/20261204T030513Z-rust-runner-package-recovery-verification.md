# Rust Runnerの配布CLIと復旧の再確認 実行Summary

- Task: rust-runner-package-recovery-verification
- Worker: Coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: runner、spec
- Updated At: 2026-12-04T03:05:13Z

## 実行結果

現行のRust Runnerを未署名配布物に組み立て、CLIが旧JSを呼ばずに起動することを確認した。署名済み0.2.1の実行ファイルには未同梱の旧JSへの参照が残る。移植計画ではR8のローカル対応を記録し、条件付きの互換性差は当初30項目のうち22項目とした。

## 変更Path

- `awop-rust-migration-plan-20261122.md`

## 検証

- `npm run release:bundle`、`npm run release:verify` をオフラインで実行した。配布物の `bin/awop-runner` でヘルプ表示、未定義コマンドと不正な状態照会の拒否を確認した。同梱のTypeScript解析でコードグラフの応答も得た。
- 配布物のRust実行ファイルのSHA-256は `d6ba5cee00955108b8bb70fb44e9013e5016a8551710e76e8d32d1aca57ef48d`。旧JSへの参照は含まない。
- Runnerの復旧・Checkpoint試験4件が成功。命令と結果のWorkflow情報の保存・照合、破損時に送信前に停止して復旧手順を返すことを再確認した。

## Findings

- ビルドでは既存の未使用コード警告が出た。署名、インストール、Staging上の試験は未実施。

## Follow-up

- 署名済み配布版のCLIとG1の実環境経路を確認する。待機理由は実行・再試行の挙動が変わる条件を照合する。
