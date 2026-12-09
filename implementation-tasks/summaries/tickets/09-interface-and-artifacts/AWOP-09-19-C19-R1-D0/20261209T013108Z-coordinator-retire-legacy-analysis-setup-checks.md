# AWOP-09-19-C19-R1-D0 旧初期解析試験の撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T01:31:08Z

## 実行結果

候補tree `c6a22c5034f17d9e4b79d120aafaa5af3ba6a1f3` で、旧TypeScriptの初期解析設定Unit・実DB試験と、それを呼ぶ手動CI、コンパイル、専用ハーネスの登録を削除した。現行Rustの `initial_analysis_demo_http.rs` と登録試験のCI定義は同じblobsを使用した。

## 変更Path

- `tests/unit/project-analysis-setup.test.ts`、`tests/integration/project-analysis-setup.test.ts`
- `.github/workflows/ci.yml`、`tests/fixtures/pr-integration-database.ts`、`tests/unit/run-compiled-tests.test.ts`、`tsconfig.control-plane-tests.json`

## 検証

- YAMLとTypeScriptのコンパイル対象を確認した。手動CIは残りの依頼受付・CLI会話を引き続き選択し、削除した名前への参照は残っていない。既存のRust試験の結果を使用した。
- `git diff --cached --check f9c1ecf` と統合パッチの新しいindexへの適用検査が成功。パッチのSHA-256は `f3f7c80edddf1938b35147cdbad6372746a28ff6482c9e29ed94d6ccf3c81fbe`。

## Findings

- 別途作成したRustの追加試験は、初回実行時に試験用の所属データが必須列を欠いていた。修正後の実DB結果は未確認のため統合パッチには含めていない。[Workerの部分報告](20261209T005754Z-slot-1-attempt-01.md)

## Follow-up

- 追加の初期解析試験に残る条件は必要に応じて個別に照合する。
