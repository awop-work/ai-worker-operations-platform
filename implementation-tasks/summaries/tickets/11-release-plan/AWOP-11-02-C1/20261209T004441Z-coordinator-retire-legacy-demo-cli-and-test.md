# AWOP-11-02-C1 旧Demo作成と固定Demo試験の撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T00:44:41Z

## 実行結果

Control Plane候補tree `6e3cfc7861d163f7a37f6a61f000a3034dd39f5b` から、旧TypeScriptのDEMO作成CLIと専用の業務処理、固定Demoの受入試験とヘルパーを削除した。作成には `awop-db create-demo-project-local`、受入にはRustの `fixed_demo` を使う。通常PRの回帰は既存の `synthetic_demo` が担当する。

## 変更Path

- `package.json`、`tsconfig.control-plane-tests.json`、`tsconfig.repository-remaining.json`
- `scripts/demo/create-demo-project.ts`、`src/control-server/demo/demo-project-creation.ts`
- `tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts`、`tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts`
- `docs/dev/demo-project-creation.md`

## 検証

- 既存の成功記録でDEMO作成、受領準備、固定Commitからの解析、下書きとMap確定の対応を確認した。成功済みの実DB試験は再実行していない。[固定Demoの検証](./20261207T123204Z-coordinator-demo-defaults-and-analysis-assertions.md) · [受領準備の検証](../../05-local-runner/AWOP-05-10-R54/20261207T123822Z-coordinator-rust-runner-readiness-ci.md)
- `tsc --showConfig` で残るコンパイル対象を読み取った。基準 `f9c1ecf` から `git diff --cached --check` が成功。統合候補パッチのSHA-256は `463b983ca5d7de7423c64222852d064ef47477fdfed8b767fdacdb846cfc6804`。

## Findings

- 固定DemoのチェックアウトやGitHub上のDEMOは操作していない。候補のGitHub ActionsとStaging反映は未実施。

## Follow-up

- 残る旧初期解析設定の手動試験は、認可失効と予約の再送条件をRust側に対応づけて削除する。
