# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 02
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T00:58:02Z

## 実行結果

[Control Planeの再レビュー](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6464353775)と[仕様の指摘](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6464354390)を確認した。Aで3回修正して両方が合格した後、手動提出前にBの提出先を変更した。変更前の実装（b96b87d4dae6）では、Bの新しい検証が通っても、不合格の評価をHTTP 409で拒否した。チケット全体では上限に達していたが、Bの修正番号は0だった。

修正後は対象ごとの番号をそのまま記録し、Workflowが上限と判断した結果IDで受領、履歴、停止、再指示を照合する。[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)と[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)に照らし、[17-10-C17](../../../../17-phase-2/tickets/AWOP-17-10-C17.md)の完了判定を維持した。

## 変更Path

- [Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213)（ade800d60d5d）、[Runner #93](https://github.com/awop-work/awop-runner/pull/93)（217e0be010da）、[Protocol #39](https://github.com/awop-work/awop-protocol/pull/39)（2cace6d00f6f）、[Workflow #16](https://github.com/awop-work/awop-workflow/pull/16)（6abbe8c7567a）、[Web #79](https://github.com/awop-work/awop-web/pull/79)（431d09cd2830）。
- Control Planeの `crates/awop-control-plane/src/` で `task_repair.rs`、`task_repair/resume.rs`、`runner_task_workflow_replay.rs`、`task_submission/` の再開判定と試験を変更した。契約一覧と固定版を同期し、`.github/workflows/ci.yml` の専用DB試験に上限到達のケースを追加した。
- [Protocolの受領・履歴契約と適合試験](../AWOP-17-10-C17-limit-contract/20261222T173624Z-slot-1-attempt-02.md)、[Runnerの停止・再開処理と試験](../AWOP-17-10-C17-limit-runner/20261223T001835Z-slot-1-attempt-03.md)を更新した。Workflowは依存先の固定版だけを変更した。Webの `src/app/project-dashboard/task-repairs.tsx` と表示試験で、チケット全体の上限とリポジトリ別の回数を区別した。

## 検証

- PostgreSQL 16の隔離DBで `finalizer_submission_task_limit_http` を実行した。AとBの修正が3回と0回のときはBの検証失敗と評価不合格を別々に、2回と1回のときはBの評価不合格を確認した。3例ともBの結果を保存し、判断待ちになった。再送で同じ上限理由を返し、Bの開始命令を参照する停止命令を発行した。
- Bの修正番号を3に変えた報告と、別の結果に対する実行指示を拒否した。担当者本人の指示が先の場合と、安全停止と承認が先の場合を試した。条件がそろうまで命令は出ず、新しい実行でBの履歴と指示を取得できた。次の修正番号は1、検証番号は前回の続きとなり、同じ指示の再送は重複扱いになった。
- Control Planeは専用DB試験6件、通常のライブラリ試験173件、HTTP契約試験12件、整形・差分検査が成功した。Protocolの契約照合、型検査、npm試験1,348件、梱包確認も成功した。
- Runnerの修正関連試験は直列で24件成功、専用環境を使う5件は対象外。Workflowのライブラリ試験は125件成功、3件は対象外。Webは固定したProtocolで型検査、静的解析、通常試験93件、UI試験912件を通し、文言調整後に表示試験159件を再確認した。
- [Control PlaneのCI](https://github.com/awop-work/awop-control-plane/actions/runs/51208871827)は2件とも成功した。複数リポジトリでの手動提出、自動提出、修正上限の3試験が実行され、すべて通った。[RunnerのCI](https://github.com/awop-work/awop-runner/actions/runs/51208267764)では提出先変更、未確認、誤った受領の拒否、再開後の再上限、停止応答の消失、契約再承認の6試験の合格を確認した。Protocol、Workflow、WebのCIも成功した。

## Findings

- 提出先の変更で古い結果が失効しても、チケット全体の修正回数は戻らない。対象の修正番号が3未満なら、サーバーが上限を確認した結果だけに印を付ける。修正番号3での上限は従来の形式を保つ。
- 変更した文書の相対リンクと見出し、差分を検査した。Opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` は修正前（1b50b66bb621）と同じ項目で失敗した。検査結果に差はなかった。
- Runnerの並列試験は一度4件失敗し、同じ範囲を直列・並列で再実行するといずれも通った。初回の失敗原因は未特定。
- 上限の承認は専用DBの試験データで設定し、Runnerは模擬接続先で確認した。実環境での配布や、再指示から実際の提出完了までの一貫試験は行っていない。

## Follow-up

- 公開候補で同じ契約版を使い、実際の承認から提出までを確認する。
