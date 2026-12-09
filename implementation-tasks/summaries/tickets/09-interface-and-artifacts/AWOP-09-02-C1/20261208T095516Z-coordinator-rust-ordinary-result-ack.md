# AWOP-09-02-C1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v6`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T09:55:16Z

## 実行結果

Control Plane `f9c1ecf` のRust版は、通常Resultを受理しても送信元Commandを `SENT` のまま残した。隔離DBで再配信時刻を過ぎたCommandに結果を送ると、Runnerの取得APIが同じCommandを返した。旧TypeScript版はCommand Result Repositoryで、結果を保存したときと認可済みの完全一致再送の両方でACKしていた。

Rustの通常Resultでは、結果保存・Safety Queue登録・元CommandのACKを同じトランザクションで確定するようにした。完全一致の再送は結果やキューを増やさず、ACK済みのCommandの時刻と版も変更しない。旧Rustで結果だけが保存された `SENT` 行は、通常Resultの保存形式とCommandの識別子が一致した場合に取得候補から外し、認可済みの再送でACKできることを確認した。

## 変更Path

- `crates/awop-control-plane/src/runner_task_plain_result.rs`
- `crates/awop-control-plane/src/runner_task_command_claim.rs`
- `crates/awop-control-plane/src/runner_result_safety.rs`
- `crates/awop-control-plane/src/runner_safety_ingress_test.rs`
- `.github/workflows/ci.yml`

## 検証

- 1台の隔離PostgreSQLで専用DBを作り直しながら、同じRust試験を修正前と修正後に実行した。修正前は結果保存後に `SENT` かつ再取得可能になり失敗。修正後は `ordinary_results_and_git_reports_are_durable_and_not_redelivered` が1件成功・失敗0・スキップ0。
- 通常用DB接続を使い切り、上限1件のWorker取得ページに先行のGit操作報告が入った状態で、通常ResultをSafety用接続から永続化できた。報告の完全一致再送で監査は増えず、内容を変えた再送は拒否された。Worker処理でGit操作監査1件と通常ResultキューのACKを確認した。内部Safety行はRunnerの取得APIに返らなかった。
- Rustフォーマット、Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査は成功。パッチのSHA-256は `8bbcce7090e21eb35a3243041d552136b72399f78b9cb32a8178379ead3ff5ae`。

## Findings

- 既存行の取得除外は通常Resultの保存形式に限定した。認可済みの再送がない場合、その旧Commandの保存上の状態は `SENT` のままになる。
- RustのIntegration Confirmation専用Resultは別経路で、実装の静的照合では元CommandがACKされる箇所を確認できなかった。別の `resultSequence` を持つResultを同じCommandに保存できる条件も、旧RepositoryとRustで差がある。各条件の運用上必要な挙動と実DB結果は未確認。

## Follow-up

- Integration ConfirmationのACKと、Map未同期のままDONEに進むPhase 1条件を専用DBで確認する。CancelのWorker発行からRunner取得・結果受理までの通し試験と、最終PRの必須CIを確認する。[通常Resultの照合](../../../2026-12/08/20261208T094959Z-review-g2-ordinary-result-ack-f9c1ecf-slot-1-attempt-01.md) · [Map未同期の照合](../../../2026-12/08/20261208T094949Z-review-g2-implementation-map-done-f9c1ecf-slot-2-attempt-01.md)
