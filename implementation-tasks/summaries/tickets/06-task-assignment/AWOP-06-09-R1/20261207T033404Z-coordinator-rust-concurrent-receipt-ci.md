# AWOP-06-09-R1 実行Summary

- Worker: `coordinator`
- Attempt: G2の同時受領とDBの原子性の検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T03:39:12Z

## 実行結果

PR #179の `38a5020163586f14d9151cfe903e2b9bde331abc` で、異なるProjectとRunnerからの同時受領を認証済みRunner HTTP入口で検証した。サービス上限1に対し一方だけが受理された。勝者にはClaim、Lease、Change Reservation、Execution、START Outboxと作業開始の証拠が各1件あり、敗者のTaskとQueueは元の状態・versionを保った。敗者のOutbox全体を含め、副作用行は0件だった。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs` のテストモジュール
- `.github/workflows/ci.yml`

## 検証

- ローカルPostgreSQL 16に81件のMigrationを適用して同時受領と既存の依存タスク受領を実行。各1件成功、スキップ0件。
- `cargo fmt --all -- --check`、`cargo clippy -p awop-control-plane --tests --locked --offline -- -D warnings`、CIのBash構文、`git diff --check` が成功。
- GitHub Actions `47741739058` のRust必須DBジョブで、新旧の受領テスト2件とFinalizer復旧4件が実際に成功した行を確認した。
- 同じCIで既存の `Critical database gates` と `check` が成功し、ワークフロー全体も成功した。

## Findings

- 再利用した試験データのRepository識別子の重複と、SERIALIZABLE競合を扱う試験の範囲を修正した。独立レビュー後に、競合を確認する入口を認証済みHTTPへ変え、敗者の全Outboxを検証した。
- 配布版 `80a6048` と比較し、Rustの製品処理とDBのMigrationは同じ。旧TypeScriptのDBゲートも現行のCIに残る。

## Follow-up

- PRの取り込みと旧DBゲートの廃止は未実施。旧ゲート全体の保証とG1の受入に応じて判断する。
