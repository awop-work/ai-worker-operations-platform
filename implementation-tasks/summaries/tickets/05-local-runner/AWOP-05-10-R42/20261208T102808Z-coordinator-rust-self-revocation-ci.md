# AWOP-05-10-R42 自己登録解除のRust回帰試験

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v10`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:28:08Z

## 実行結果

旧 `control-plane@26d9455` の `runner-self-revocation.test.ts` を、Rust `f9c1ecf` の既存試験と照合した。通常の解除でCredential、Session、ProjectとRepositoryの連携の履歴を保持し、別Runnerの全記録と解除後の再送前後の状態が変わらないことを確認した。解除済みRunnerに4種類の有効な連携を一つずつ残した場合は、どのケースも再送を拒否し、状態を修復する書き込みは発生しなかった。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `self_revocation_` の新規2試験は専用PostgreSQLで成功、失敗・スキップ0件。別Runnerの資格情報、旧資格情報、期限切れ、別Originの資格情報も拒否した。
- Rustフォーマット、対象Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 途中書き込み失敗、Session接続競合、Credential更新競合は基準版の既存Rust試験が対応する。今回の実行は追加した試験に絞った。 [旧ゲートの事前照合](../../../2026-12/08/20261208T100748Z-review-g2-critical-auth-db-retirement-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- G2の最終候補の必須CIで新規2試験の実行を確認する。旧CIゲートは現行版に残っている。
