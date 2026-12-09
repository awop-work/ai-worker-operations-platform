# AWOP-05-10-R26 資格情報発行後のBrowser登録解除

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v12`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:45:30Z

## 実行結果

本物の再認証HTTP要求がRunnerの行をロックし、Browserの登録解除要求が待機してから、再認証を先に確定させた。登録解除は空本文の204を返し、元の資格情報と新しく発行した資格情報はいずれも失効日時付きで保持された。新しい資格情報による接続と、未使用の別コードによる再認証はいずれも拒否された。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`

## 検証

- `browser_removal_revokes_a_credential_committed_while_removal_waits` は専用PostgreSQLで1件成功、失敗・スキップ0件。実DBで両要求のロック待ちを確認した。
- Rustフォーマット、対象Clippy、候補のCI設定と基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧 `runner-registration-removal.test.ts:174-194` が対象とした発行先行の順序を補った。通常の登録解除、途中失敗、接続と競合した場合の結果は既存の実DB試験を使った。 [今回の照合](../../../2026-12/08/20261208T103913Z-review-g2-browser-removal-ci-retirement-f9c1ecf-slot-1-attempt-01.md) · [既存の試験結果](20261208T091950Z-coordinator-rust-browser-runner-removal.md)

## Follow-up

- 統合候補の必須CIで新規試験の実行を確認する。旧TypeScriptゲートは現行版に残っている。
