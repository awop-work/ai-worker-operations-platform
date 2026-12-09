# Rustの復元世代更新と制約違反時のロールバック

- Task: AWOP-10-04-C0
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v19`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:13:07Z

## 実行結果

専用PostgreSQLで、復元世代を更新途中のトランザクション内からは新しい世代のRunner接続だけが有効になることを確認した。別の接続からは更新前の状態が見え、ロールバック後も状態が同じだった。

存在しない操作者で実際の復元処理を呼び、世代を書き込む外部キー制約で失敗させた。世代、Runner接続、Runner資格情報、結果、命令、Lease、Taskの行は更新前のままで、元の接続から同じ結果を再送できた。成功する復元の直後には、旧接続からの同じ再送を拒否した。

## 変更Path

- `crates/awop-control-plane/src/runner_safety_ingress_test.rs`
- `.github/workflows/ci.yml` の旧ゲート2件は先行6件と合わせた別の撤去候補。

## 検証

- `cargo +stable test --locked --offline -p awop-control-plane --lib --no-run` が成功。
- 専用PostgreSQLへMigrationを適用し、`ordinary_results_and_git_reports_are_durable_and_not_redelivered` を実行。1件成功、失敗・スキップ0件。最初の実行で試験用のSQL列名が誤っていたため、修正後に対象の試験1件を実行し直した。
- Rustのフォーマット、対象テストを含むClippy、基準tree `ce546746` への候補パッチ適用検査が成功。
- 旧ゲートを8件外す差分は適用検査とYAML解析が成功。残る旧ゲートは13件。Runner登録解除の置換には既存の実DB成功記録を使用し、再実行はしていない。

## Findings

- 旧 `awop-10-04-c0-restore-generation-invalidation.test.ts` の製品経路は、外部キー制約違反のロールバック、トランザクション内外の世代参照、復元成功時の増分を検査する。今回の追加と既存Rustの復元・失効試験で対応を確認した。旧試験のFixture自体の後片付けを検査するケースは、専用DBで実行する現在の試験に引き継ぐ製品挙動がない。
- Runner登録解除は、拒否・状態不変、Project横断の失効、処理途中の失敗、Credential発行・接続・再認証との競合に対応するRust試験と既存の成功記録を確認した。 [候補の照合](../../../2026-12/08/20261208T120709Z-review-g2-demo-removal-and-ownership-gates-slot-2-attempt-01.md)
- 取消し受付の旧2ゲート、Repository所有権、DEMOの旧ゲートは撤去候補に含めていない。 [取消し受付の照合](../../../2026-12/08/20261208T120601Z-review-g2-cancel-repository-contract-parity-slot-1-attempt-01.md)

## Follow-up

- 旧ゲート撤去の受入は、G1と統合候補のRust必須CI成功を確認してから行う。Staging配布と生のS3接続はこの試験の対象外。
