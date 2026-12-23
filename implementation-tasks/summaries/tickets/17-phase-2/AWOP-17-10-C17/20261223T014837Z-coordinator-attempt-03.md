# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 03
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T02:05:10Z

## 実行結果

[Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6471409027)、[Runner #93](https://github.com/awop-work/awop-runner/pull/93#pullrequestreview-6471409731)、[仕様 #301](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6471410526) の指摘を確認した。[前回](./20261223T003306Z-coordinator-attempt-02.md)はBの開始命令だけを調べていた。修正前の ade800d60d5d では、先に合格していたAの再開に必要な履歴を取得するとHTTP 409になった。

Bの安全停止、担当者本人の指示、承認を同じ実行に結び付けた。RunnerはAの合格記録も照合し、両方を新しい実行で検証・評価する。以前の合格を提出の根拠に使わない。[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)と[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)に従い、指示後の最初の修正をチケット全体で1回と数える。

## 変更Path

- Control Plane #213（a2bce61bcdb6）で `crates/awop-control-plane/src/` の `task_repair.rs`、`task_repair/resume.rs`、`task_submission/integration.sql`、`task_submission/pair_test.rs` を修正。Workflowの固定版を `.cargo/config.toml`、`Cargo.toml`、`Cargo.lock` と `vendor/workflow/` に反映した。
- [Runner #93](https://github.com/awop-work/awop-runner/pull/93)（2be931b6b3b4）の受領、再開、試験は[Runnerの作業記録](../AWOP-17-10-C17-peer-runner/20261223T013437Z-slot-1-attempt-01.md)を参照。
- [Workflow #16](https://github.com/awop-work/awop-workflow/pull/16)（8fc1e8d15e11）の `src/finalizer_queue/manual.rs` で、Git操作前の再指示と通信断からの復旧を区別した。

## 検証

- PostgreSQL 16の専用DBで `finalizer_submission_task_limit_http` を実行した。AとBの修正が3回と0回のときにBの検証失敗と評価不合格、2回と1回のときにBの評価不合格を試した。再指示後、Aは検証1・修正0、Bは検証2または3・修正1。3例とも再送を含めて再開は1回だった。停止時の版を書き換えると手動提出が拒否された。
- Control Planeの `cargo test --locked --offline` で単体173件、HTTP契約12件が成功。通常は対象外のDB試験から複数リポジトリの提出3件、再指示と報告3件を別途実行し、6件とも成功。複数の試験で同じ結果IDを使うと主キーが重複したため、ケースごとに分けて同じDBで再確認した。
- Runnerの修正関連試験は直列で25件成功、5件対象外。両方の開始順、保存直後の中断と再送、異なる履歴や指示の拒否を `repair_task_resume_both_start_orders` で再確認した。Workflowの `cargo test --locked --offline --lib` は125件成功、3件対象外。同梱152ファイルのチェックサムと、正規化した `Cargo.toml` を除く151ファイルの内容が固定版に一致した。
- 追加の結合試験では、両リポジトリの作業用コピーで `finalizer_submission_task_limit_http` にRunnerの `SessionLane` を接続した。Control Planeの応答をそのまま渡し、Runnerからリースの照合、停止結果、検証・評価の結果と修正報告をルーターに送った。試験中も接続確認を送信した。各例でRunnerが両方の開始命令を処理し、新しい検証・評価を計4件保存した。提出先を2件とも確認し、手動2例、自動1例が `DONE` になった。完了後の同一報告も重複として返った。
- 仕様の変更に含まれる参照16件と `git diff --check` は問題なし。Opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` は修正前（2ae6535d683e）と今回で同じ指摘を返した。既存の工数集計と判断IDの差は今回の対象外とした。

## Findings

再指示時は通信断の復旧記録がなく、手動提出を開始できなかった。さらに完了後の再送では、同じ受領に対応する新旧のリースが同時に見つかった。再指示に対する停止記録と新しい検証結果を照合し、実行開始時刻に一致するリースを参照すると、同じ報告は重複として受理された。

## Follow-up

外部のAIとGit操作は模擬した。実サービス上の提出、配布、運用DBの更新は行っていない。試験用の接続処理は一時コピーだけに置いた。各PRには、両方の開始順を確認するRunnerの試験と、提出完了まで確認するControl Planeの試験を分けて含めた。
