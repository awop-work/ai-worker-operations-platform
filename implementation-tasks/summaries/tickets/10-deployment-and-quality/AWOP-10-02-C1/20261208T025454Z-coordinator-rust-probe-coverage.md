# AWOP-10-02-C1 Rustの移行・互換検証に残っていた回帰

- Worker: `coordinator`
- Attempt: 旧プローブの回帰をRustの既存テストへ統合
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-08T02:54:54Z

## 実行結果

旧TypeScript試験と現行Rustの照合を受け、次の回帰7件を既存Rustモジュールに追加した。

- ループバックの専用DBだけを受理し、許可したスキーマと確認名を検査する。
- Gitの固定ツリーからスキーマ・モデル・SQLを出力する。作業ツリーの編集と対象外ファイルを取り込まず、実行可能属性付きのSQLを拒否する。
- 移行履歴に対し、既存ファイルとlockを保った追記を受け入れる。削除、冒頭挿入、ハッシュとlockの変更を拒否する。
- 互換性試験の元の安全性条件・シードが変わっていれば、試験ファイルの書き換え前に止める。互換性試験のスキップ・件数不一致を拒否し、失敗した子プロセスの出力を返さない。

## 変更Path

- `tools/awop-ops/src/probe/mod.rs`
- `tools/awop-ops/src/probe/migration.rs`
- `tools/awop-ops/src/probe/compatibility.rs`
- `docs/migrations/rust/feature-inventory.md`

## 検証

- `tools/awop-ops/cargo test --offline probe::` は追加7件と既存2件の計9件成功。実PostgreSQLとDockerを用いず、Gitは試験が作る一時ツリーのみを使った。
- `git diff --check` は対象ファイルで成功。専用DB・確認・履歴・旧Fixtureを使う通常入口の処理順を差分で照合した。

## Findings

- 旧プローブの各ケースを全部同じテストに読み替えず、実質的な挙動を照合した。旧比較経路の起動から最終の一時領域削除までの一続きの検証、確認前に旧Prismaの検証が落ちた場合の停止は、今回の実行範囲に含めていない。[旧試験のレビュー](../../../2026-12/08/20261208T024818Z-review-g2-central-migration-test-retirement-slot-1-attempt-01.md)

## Follow-up

- 残る比較経路の結合を照合し、G1の受入後に旧プローブ2ファイルの撤去を判断する。配布Workflowの試験は既存CIで引き続き実行する。
