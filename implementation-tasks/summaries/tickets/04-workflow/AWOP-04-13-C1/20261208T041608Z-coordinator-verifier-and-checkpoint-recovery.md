# AWOP-04-13-C1 Verifier失敗と再計画のCheckpoint回帰

- Worker: Coordinator
- Attempt: 旧結果継続ゲートの第8・第10ケースを同じRust実DB試験で検証
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T04:16:08Z

## 実行結果

- Verifierの失敗結果と証跡を各1件保存し、同じDBで作り直したHTTPルーターから担当Runner向けの `VALIDATION_REPLAN` を取得できた。Taskは `IN_PROGRESS` を維持し、新規Snapshotは作成されなかった。
- 実装中の停止提案を受理し、Supervisorの再計画結果を送った。専用DBのトリガーでCheckpointの挿入だけを失敗させ、新しい結果、証跡、Outbox、判断待ち、履歴、Claim・Lease・予約が変わらないことを確認した。保存済み結果からの再試行でも挿入まで到達し、試行前の状態を保持した。挿入への到達はロールバックで戻らないシーケンスの増分で確認した。

## 変更Path

- Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs`
- specの `docs/migrations/rust/feature-inventory.md`

## 検証

- `90c0bd4` の製品ソースに登録作業ツリーと同じ試験ファイルを重ね、81件の移行を適用した専用PostgreSQLで `session_http_matches_cookie_csrf_and_persisted_transition` が成功1件、失敗・無視0件。専用DBとロールは片付けた。
- 検証した差分をControl Planeの登録作業ツリーへ適用した。試験ファイルとSQLマイグレーションは実DBで使ったコピーと一致し、対象のWorkflow・HTTP経路とCargo.lockは固定版との差分がない。登録作業ツリーで `cargo +stable test --no-run --test browser_auth_http --locked --offline`、対象ファイルの `rustfmt --check`、`git diff --check` が成功。実DB試験は固定コピーで1回実施した。
- 適用差分のSHA-256は `6c2db0160be2631b36746a39abfafa26589df16315f30f4ba7f496ff51bd1d4c`、適用後の試験ファイルは `b43ba7caf3956cc4967dfe311ec36b57a408be78fd6584e66c01c7ecfa79a215`。

## Findings

- Specialistの報告はCheckpoint挿入へ到達する実測がないpartialだったため、Coordinatorが実DBで補った。旧ゲートではCheckpointの読み取りを失敗させていた。Rust側では後続挿入の失敗を注入し、同じ永続状態とロールバック条件を確認した。 [失敗境界の照合](../../../2026-12/08/20261208T041044Z-review-g2-replan-checkpoint-rollback-fixture-slot-1-attempt-01.md)

## Follow-up

- 旧ゲートのScope停止4分岐、Verified ImpactからFinalizerへの配信順序、通常CLI受領記録を起点にした回帰、統合版の必須CIを確認する。
