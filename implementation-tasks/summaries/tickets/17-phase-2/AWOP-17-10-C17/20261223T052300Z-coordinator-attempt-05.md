# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 05
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T05:23:00Z

## 実行結果

[Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6472890168)、[Runner #93](https://github.com/awop-work/awop-runner/pull/93#pullrequestreview-6472890423)、[Protocol #39](https://github.com/awop-work/awop-protocol/pull/39#pullrequestreview-6472890686)と[仕様 #301](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6472891402)の共通指摘を確認した。[前回の修正](./20261223T031048Z-coordinator-attempt-04.md)では、AとBがともに評価を終えていることを前提にしていた。[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)と[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)では、検証の差し戻しも同一チケットの修正上限に含める。

Bが3回の修正を使い切って停止し、担当者本人が再指示した場合を確認した。安全停止と承認、実行権限、命令と履歴を照合し、両方で新しい検証と評価に合格した後に提出を完了した。[対象チケット](../../../../17-phase-2/tickets/AWOP-17-10-C17.md)の完了判定を維持した。

| 停止時のA | 再開時の確認と処理 |
| --- | --- |
| 実装完了、初回検証の応答なし | 初回の検証命令を失効させる。実装結果とRunnerの通知・解放記録が一致すれば、新しい実行の検証番号1、修正番号0から始める。 |
| 検証不合格、再計画待ち | 再計画の命令を失効させる。不合格を残し、次の検証番号と修正番号1で再開する。 |
| 検証合格、評価待ち | 未回答の評価命令を失効させる。合格を履歴に残し、新しい検証結果を使って評価する。 |
| 評価で未達 | 元の評価結果と未達の条件を引き継ぎ、再検証してから評価する。 |
| 評価で未確認 | 不足していた根拠と次の確認内容を引き継ぎ、新しい根拠で評価する。 |
| 評価合格 | 旧結果を残して新しい実行で検証・評価をやり直す。 |
| 実装中、結果の通知・解放が未確認、または中断の処理が未完了 | この再開経路では拒否する。空の履歴だけで処理の完了を判断しない。 |

## 変更Path

- [Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213)（e527cb90a976）で `crates/awop-control-plane/src/task_repair.rs`、`task_repair/resume.rs`、`runner_task_workflow_replay.rs`、`task_submission/{pair,receipt}_test.rs` を更新し、`contracts/operations.json`、Cargoの固定版と同梱Workflowを同期した。
- [Runner #93](https://github.com/awop-work/awop-runner/pull/93)（58ff21165884）で `crates/awop-runner/src/runtime/repair_handoff.rs` と `tests/stages/repair.rs`、依存と配布検査の固定版を更新した。[検証結果がある場合の作業記録](../AWOP-17-10-C17-validation-runner/20261223T042449Z-slot-1-attempt-01.md)を参照。
- [Protocol #39](https://github.com/awop-work/awop-protocol/pull/39)（1f73654db440）で `browser-api/task-repair.ts` と `crates/awop-protocol/src/rules/browser/task_repair.rs` の履歴照合、仕様、共通試験を更新した。[Workflow #16](https://github.com/awop-work/awop-workflow/pull/16)（52459203be1f）でCargoの固定版を、[Web #79](https://github.com/awop-work/awop-web/pull/79)（c7792d19c3c3）で依存と `tests/project-dashboard/render.integration.test.tsx` を更新した。
- 仕様 #301では `detailed-design/api/README.md` と17章の対象チケット、索引に停止時の状態、照合条件、試験結果を記録した。

## 検証

- 一時コピーでControl PlaneのHTTPルーターとRunnerの `SessionLane` を接続し、PostgreSQL 16の隔離DBで `finalizer_submission_task_limit_http` を実行した。上表の最初の3例で、本人の指示は各1件、両対象の新しい検証・評価は計4件だった。Aの検証番号は順に1・2・2、Bはどの例も5で修正番号1だった。いずれも手動提出後に `DONE` となった。
- Control Planeの `cargo test` で単体173件、HTTP契約12件が成功した。通常実行から除外したDB試験など120件のうち、対象の修正履歴3件と提出3件を専用DBで個別に実行し、すべて成功した。評価未達・未確認が残る場合と、合格後の手動・自動提出の回帰を含む。上限で停止する8例は、いずれも再指示1件、新しい合格結果4件で `DONE` になった。`cargo fmt` と `cargo clippy --workspace --all-targets -- -D warnings` が成功した。同梱152ファイルのチェックサムを照合し、正規化した `Cargo.toml` を除く151ファイルがWorkflowの固定版と一致した。
- Runnerの修正関連試験26件が成功した。固定版更新後にリリース検査13件が成功し、最終版の `cargo test` では初回検証前を含む再開試験3件で、両方の開始順、再起動・再送、不正な証明の拒否を確認した。Workflowのライブラリ試験125件、Webの型検査、対象LintとTask詳細の描画試験61件が成功した。
- Protocolの型検査、`npm test`、Rust・TypeScriptの契約照合、`npm pack --dry-run` が成功した。全体の整形検査は既存の差分を指摘した。変更前後でファイルの場所と行番号を除いて同じ内容だった。
- 変更文書の参照と `git diff --check` を確認した。Opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` は修正前と同じ指摘が残った。

## Findings

修正前はAの検証が不合格の場合と初回検証前の場合に、再開の証明を求めるとHTTP 409になった。検証合格後には未回答の評価命令が残った。停止時に、同じ実行・接続・復元世代の未回答命令だけを失効させた。回答済みの結果は残し、未解決の評価がある場合は引き継ぐ項目を照合する。検証結果があるAでは `peerResumes` を通してBの指示とAの直前の結果を結び、Aに上限到達を記録しない。

## Follow-up

初回検証前の照合は、実装完了が確定し、通常の初回検証が未回答のケースに限る。途中で中断した処理の自動再実行や、修正途中で新しい実装結果だけが届いた場合の復旧は、この証明の対象外。結合用の接続処理は一時コピーに置き、外部AIとGit操作は模擬した。実サービスへの提出、マージ、配布、運用DBの更新は行っていない。
