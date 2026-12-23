# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 04
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T03:10:48Z

## 実行結果

[Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6472130556)、[Runner #93](https://github.com/awop-work/awop-runner/pull/93#pullrequestreview-6472130826)、[仕様 #301](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6472131314)の共通指摘を確認した。[前回](./20261223T014837Z-coordinator-attempt-03.md)はAの合格後にBで上限に達する場合を検証した。今回は両方が未達の場合と、Aが未確認でBが未達の場合を試した。

修正前のControl Plane a2bce61bcdb6では、AとBが未達の状態でBが3回修正した後、本人の再指示を経てもAの開始命令の照合がHTTP 409になった。[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)と[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)に従い、Bの停止に対する指示を変更せず、A自身の未解決項目と新旧の実行を結び付けた。Aの旧評価に上限到達の印は付けていない。

## 変更Path

- Control Plane #213（db2bacf233cc）で `crates/awop-control-plane/src/` の `task_repair.rs`、`task_repair/resume.rs`、`runner_task_workflow_replay.rs`、`task_submission/{pair_test,receipt_test}.rs` を変更。契約一覧、Cargoの設定と固定版、`vendor/workflow/` を同期した。
- [Runner #93](https://github.com/awop-work/awop-runner/pull/93)（836f8b0708ec）で停止時の履歴と報告の照合、回帰試験、Protocolの固定版を更新した。[Runnerの作業記録](../AWOP-17-10-C17-unresolved-runner/20261223T024724Z-slot-1-attempt-01.md)を参照。
- [Protocol #39](https://github.com/awop-work/awop-protocol/pull/39)（85080061bb8a）で `TaskRepairHistory.peerResumes` とRust・TypeScriptの検査、[Web #79](https://github.com/awop-work/awop-web/pull/79)（38639853166b）で `task-repairs.tsx` の履歴表示と試験を更新した。[Workflow #16](https://github.com/awop-work/awop-workflow/pull/16)（626ea25a4b04）ではProtocolの固定版のみ変更した。
- 仕様 #301のAPI設計と17章の索引、[対象チケット](../../../../17-phase-2/tickets/AWOP-17-10-C17.md)に照合方法と確認結果を記録した。

## 検証

- PostgreSQL 16の隔離環境でControl PlaneのHTTPルーターとRunnerの `SessionLane` を接続した。両方が未達の場合も、未達と未確認が残る場合も、停止確認・承認・本人の指示1件を経て新しい実行で両方の開始命令を処理した。検証番号はAが2、Bが5で、修正番号はどちらも1だった。両方の検証・評価の計4件が同じ指示IDで記録され、各ケースで手動提出後に `DONE` となった。
- Control Planeの単体173件、HTTP契約12件、修正履歴の隔離DB試験3件、提出の隔離DB試験3件が成功した。従来の合格済みAの手動・自動提出も確認した。同梱Workflowの152ファイルのチェックサムと、正規化した `Cargo.toml` を除く151ファイルの内容を固定版と照合した。
- Runnerは修正関連の直列試験25件が成功した。新しい固定版で両方の開始順、再起動・再送、履歴の改ざん拒否を再確認し、リリース検査13件も成功した。Workflowのライブラリ試験125件、Webの型検査、対象LintとTask詳細の試験59件が成功した。
- Protocolは型検査、npm test、Rust・TypeScriptの全契約照合と梱包のドライランが成功した。全体の整形検査では既存の差分を検出した。ファイルの所在と行番号を除いて変更前と同じ指摘だった。
- 変更した文書のリンクと差分を確認した。Opsの追跡表、判断IDの対応、未決事項の検査では、変更前と同じ不整合が残った。

## Findings

結合試験で、未応答の再計画が再送可能になると上限到達後も停止命令より先に届いた。停止命令を登録する同じトランザクションで、同じ実行と接続に属し、結果が未確定の再計画だけを失効させた。未確認の条件を再評価する試験では、検査の要約を別の文言に変えただけでは拒否された。保存状態を比較した新しい検査結果を対象の条件から参照すると合格した。

## Follow-up

結合用の接続処理は一時コピーに置いた。外部AIとGit操作は模擬した。実サービスでの提出、マージ、配布、運用DBの更新は行っていない。
