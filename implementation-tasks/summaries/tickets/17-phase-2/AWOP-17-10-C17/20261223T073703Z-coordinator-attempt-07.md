# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 07
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T07:37:03Z

## 実行結果

[Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6474955377) の指摘を [要件7.7](../../../../../requirements/04-workflow.md#77-finalizer)、[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)、[AC-14](../../../../../requirements/12-acceptance-scenarios.md#ac-14-prの提出先とdone)、[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) と照合した。担当者がPRの提出先を選び直した後、別のリポジトリで修正上限に達すると、同じ本人が再指示しても処理を再開できなかった。新しい提出先で検証をやり直して提出できるように修正し、[C17の完了条件](../../../../17-phase-2/tickets/AWOP-17-10-C17.md)を再確認した。

[Runner #93](https://github.com/awop-work/awop-runner/pull/93#pullrequestreview-6474955776) は既存の実装完了の証明をそのまま受け取れる。公開契約と固定版は変更していない。[仕様 #301](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6474956081) には提出先を選び直した場合の再開条件と検証結果を追記した。

## 変更Path

- Control Plane `7358d4931f0e` の `crates/awop-control-plane/src/task_repair/resume.rs` で、最新の実装結果と、その後に発行された検証命令の対応を確認する。
- 同クレートの `src/task_submission/pair_test.rs` と `src/task_submission/receipt_test.rs` に、初回検証前と修正後の2例を追加した。
- 仕様の `detailed-design/api/README.md`、第17章の一覧とC17の記録を更新した。

## 検証

- 修正前の `26ddd091b992` では2例とも再開証明の照会がHTTP 409になった。修正後は停止確認、承認、担当者本人の再指示を経て、両方のリポジトリで新しい検証と評価に合格した。再送で指示は増えず、手動提出後にどちらの例も `DONE` になった。
- 隔離したPostgreSQLに113件の移行を適用した。修正履歴、未完了の修正、評価のHTTP試験3件と、手動・自動提出および上限停止を確認するHTTP試験3件が通った。上限停止の全11例で、再指示の記録は各1件、新しい検証と評価の合格は各4件だった。
- Runner `a73fe40528a5` の実行処理と修正後のControl PlaneのHTTP処理を一時コピーで接続した。AIとGit操作は模擬した。次の表の番号は再開後の検証番号と修正番号を順に示す。

| Aの検証が未回答だった時点 | Aの提出先の変更 | 再開後の提出先 | Aの番号 | Bの番号 |
| --- | --- | --- | --- | --- |
| 初回実装後、命令取得済み | develop → main | main 第2版 | 1、0 | 5、1 |
| 修正実装後、命令取得前 | develop → main → develop | develop 第3版 | 2、1 | 4、1 |

- 途中の選択記録の改変、別の実装の検証命令に第3版の番号を付けた差し替え、途中の検証命令の証明失効はいずれもHTTP 409になった。正しい記録に戻すと元の証明を取得できた。
- [初回の報告](../AWOP-17-10-C17-reselection/20261223T072952Z-slot-1-attempt-01.md)で実行環境の制限により失敗した署名ソケット試験は、Coordinatorの全体試験で通過した。[再試行](../AWOP-17-10-C17-reselection/20261223T073731Z-slot-1-attempt-02.md)では結果番号を文字列として比較する処理を修正し、対象試験2件と全ターゲットのClippyが通った。最終版で整形検査と差分検査、ライブラリ試験173件、HTTP契約試験12件が成功した。ライブラリ試験の通常実行では120件が除外された。
- 変更文書の参照と差分を確認した。Opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` では、変更前と同じ指摘が残った。

## Findings

[前回](./20261223T063104Z-coordinator-attempt-06.md)は提出先の変更を伴わない検証待ちを確認した。Workflow `52459203be1f` は提出先を変えるたびに直前の検証命令を失効させ、元の命令IDと操作IDに新しい版番号を付ける。旧処理は最新の実装の後に検証命令が1件だけあることを前提にしていた。

修正後は同じ実装の後に続く命令を対象ごとに順に読み、すべてが未回答のまま失効したことを確認する。元の実装結果から両IDを復元し、選択版の連続性、発行時の提出先と証明、命令内容、旧リースと再開後の提出先を照合する。前回の検証・評価の記録と未達項目は維持する。

## Follow-up

[前回の記録](./20261223T063104Z-coordinator-attempt-06.md)にあるリース期限直前のHTTP 503は今回の結合試験では再現しなかった。発生原因は未確定。実サービスでの提出、運用DBの変更、マージ、配布は行っていない。
