# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: 06
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T06:31:04Z

## 実行結果

[Control Plane #213](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6474137975)、[Runner #93](https://github.com/awop-work/awop-runner/pull/93#pullrequestreview-6474136865)、[仕様 #301](https://github.com/awop-work/ai-worker-operations-platform/pull/301#pullrequestreview-6474138472)で指摘された再開の不具合を修正した。[前回の記録](./20261223T052300Z-coordinator-attempt-05.md)で対象外としていた修正後の検証待ちも、実装結果の受理、通知、リソース解放を確認できれば、担当者本人の再指示で再開できる。[要件7.10](../../../../../requirements/04-workflow.md#710-自動修正と担当者の判断)、[AC-26](../../../../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示)、[対象チケット](../../../../17-phase-2/tickets/AWOP-17-10-C17.md)に照らして再開条件を確認した。

## 変更Path

- Control Plane `26ddd091b992` で `crates/awop-control-plane/src/task_repair/resume.rs`、`crates/awop-control-plane/src/task_submission/pair_test.rs`、`crates/awop-control-plane/src/task_submission/receipt_test.rs` を変更した。
- Runner `a73fe40528a5` で `crates/awop-runner/src/runtime/repair_handoff.rs` と `crates/awop-runner/tests/stages/repair.rs` を変更した。[Runnerの作業記録](../AWOP-17-10-C17-ack-runner/20261223T062452Z-slot-1-attempt-01.md)に拒否条件と試験結果を記載した。
- 仕様の `detailed-design/api/README.md`、チケットと第17章の一覧に、停止時の状態と再開後の番号を記載した。

## 検証

- Control Planeのライブラリ試験173件とHTTP契約試験12件が成功した。通常実行で除外された試験のうち、隔離したPostgreSQLで修正履歴・評価の3件と複数リポジトリの提出に関する3件を実行した。上限停止の9例すべてで再指示は各1回、新しい検証と評価は2リポジトリで計4件成功し、提出後に `DONE` になった。整形、Clippy、差分検査も通過した。
- Runnerの修正関連試験28件が成功した。Aの直前の結果が検証不合格または評価未達の2通りと、A・Bの開始順2通りを組み合わせた。初回の実装証明への差し替え、履歴の欠落、通知や解放の未完了、中断を拒否し、再起動と再送でも修正回数が増えなかった。
- Control PlaneのHTTP処理とRunnerの実行処理を一時コピーで接続し、AIとGit操作を模擬した。Aが1回、Bが2回修正して上限で停止した。本人の再指示後に両方の実行を再開し、Aは検証番号2、Bは4、修正番号はともに1で検証と評価を通過した。手動提出を模擬し、両方の下書きPRの結果を受理して `DONE` になった。
- 隔離DBと試験用の一時コピーで、実装結果の受理前に旧リースを解放した場合と、修正後の検証命令の内容を初回分に差し替えた場合を調べた。どちらも再開の照会はHTTP 409になり、正しい記録に戻すと元の証明を取得できた。初回と修正後で検証入力の照合値が同じでも、命令IDと操作IDの違いを検出した。
- 文書の参照と差分を確認した。Opsの `check:traceability`、`check:decision-mapping`、`check:open-decisions` は変更前と同じ指摘で失敗した。

## Findings

修正前はAの評価履歴が残ると、次の検証が未回答でもサーバーの応答から `peerImplementation` が欠落した。Runnerも実装完了時に履歴があると再開を拒否した。修正後は履歴と実装完了を別々に照合する。今回の試験では、Aの初回と修正後の変更内容の識別子が同じだった。旧実行のリース、担当者、契約、作業場所を照合し、修正後の実装結果から発行した検証命令が失効していることを確認した。未達項目と過去の結果は保持した。既存の証明を使うため、公開契約とProtocolの固定版 `1f73654db440` は変更していない。

## Follow-up

実行中や結果不明の処理は停止を維持する。最終版の結合試験では、リース期限の直前に模擬提出の下書きPR命令を取得しようとして、一度HTTP 503が返った。原因は特定できていない。同じ版を単独で実行したところ、両方の結果を期限内に受理した。実サービスへの提出、マージ、配布、運用DBの更新は行っていない。
