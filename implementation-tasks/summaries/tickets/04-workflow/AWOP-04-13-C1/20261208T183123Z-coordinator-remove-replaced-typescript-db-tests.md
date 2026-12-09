# AWOP-04-13-C1 移行済みの旧DB試験を削除

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T18:31:23Z

## 実行結果

Rust試験に対応づけた旧必須DB試験21ファイルを、Control Planeの隔離候補 `a54a1b1ef64ad8a375a67eb8663df85209af6719` から削除した。以前の候補で必須CIから外した試験を対象とし、手動CIとTypeScriptコンパイルに残っていた登録も削除した。対象にはRunner登録・接続、Repository所有、コメント、会話結果、Project作成、Task状態、安全な停止、取消し、招待、復元世代、DEMO回帰、Project間の公平な受付、WAITING中のLeaseが含まれる。

## 変更Path

- `tests/integration/` の旧DB試験21ファイル。
- `.github/actions/run-foundation-database-gates/action.yml`、`.github/actions/run-workflow-database-gates/action.yml`、`.github/actions/run-product-database-gates/action.yml`
- `tests/fixtures/pr-integration-database.ts`、`tsconfig.control-plane-tests.json`

## 検証

- 削除リストは `f9c1ecf` と必須CIの候補差分から抽出した21件と一致した。残ったCI登録が現存する試験を指し、手動ActionのYAMLと `tsc --showConfig` の読取が成功した。
- `git diff --cached --check f9c1ecf` が成功。統合候補パッチのSHA-256は `0c22aae4e5c3ac2baa9fd72e96fe39b7374bf618cf71f3a8`。
- 実DBで成功済みのRust試験を再実行せず、これまでの実行結果を使用した。[前回のCI撤去候補](./20261208T163504Z-coordinator-control-plane-ci-retirement-candidate.md) · [公平な受付とWAITING](../../06-task-assignment/AWOP-06-09-R2/20261208T162809Z-coordinator-fair-queue-and-waiting-handoff.md)

## Findings

- 旧CLI受付など、移行判定が残る手動試験は候補に含まれている。今回の候補でGitHub Actionsは未実行。

## Follow-up

- 今後の旧試験撤去をまとめた候補で必須Rust CIを確認する。
