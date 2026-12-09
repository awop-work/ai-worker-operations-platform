# review-g2-runner-git-reconcile-retirement-5375901 実行Summary

- Task: review-g2-runner-git-reconcile-retirement-5375901
- Worker: slot-1
- Attempt: 3b61a1f3-dbdd-4bd8-8fb5-398fa6a992ee
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T16:40:21.725Z

## 実行結果

固定 Git object 537590140efd8418a0e58fec8a6995418caf41b0 を確認した。旧ゲートの成功済み・未通知 Push と同じ条件について、Rust の通常経路が実状態を照合してから保存済み結果を再送する保証は確認できない。再実行防止と受理後の通知状態保存には対応する経路があるが、旧ゲートを外す根拠としては条件が不足する。

## 変更Path

- なし

## 検証

- git show 537590140efd8418a0e58fec8a6995418caf41b0:<対象パス>: CI、旧統合試験、Rust の対象実装を読み取り専用で確認。試験は再実行していない。

## Findings

- 報告（未検証）: 観測事実・旧ケース: tests/integration/awop-09-02-git-notification-reconcile.test.ts は、旧 Session の SUCCEEDED・NOT_NOTIFIED Push を Journal に保存し、再接続後の新 Session で MATCHED の観測結果に基づき、同一 operationId・digest・旧 executionId の結果を送信し、Journal を NOTIFIED にした後、新 Execution へ再開する単一ケース。Observer は fixture であり、実 Git の照会自体を検証していない。CI は .github/workflows/ci.yml でこの統合試験の存在と統合スイートでの実行を要求する。
- 報告（未検証）: 観測事実・再実行防止と再送: crates/awop-runner/src/runtime/installed_finalizer.rs:140-180 は、新 Session に再発行された同一命令と保存済み結果・digest 等を照合し、Git effect を呼ばずに結果を送る。ACCEPTED または DUPLICATE の後、保存行と権限が維持されている場合に通知済みを記録する。これは Control Plane の命令再取得を前提とする別経路であり、旧ケースと同じ実状態照合を示すものではない。既存記録 implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261203T163410Z-coordinator-rust-finalizer-reclaimed-result.md はこの再送と二重 Git 操作防止を報告しているが、固定 object と同一 snapshot の試験結果とは明示していない。
- 報告（未検証）: 観測事実・照合権限と永続状態: crates/awop-runner/src/runtime.rs:294-375 および runtime/recovery_session.rs:218-313 は、復旧待ちの通常経路で停止済み Checkpoint、現在の Session・登録・binding と Control Plane の READ 応答を確認してから実 Git を読み取り、CONFIRM の受理証拠を永続化する。既存記録 AWOP-09-19-C11-D1-R1/20261207T040703Z-coordinator-installed-finalizer-recovery.md は、実 Git の読み取り、CONFIRM 応答喪失後の同一内容再送と DUPLICATE、証拠保存を報告する。ただし対象は修正作業コピーであり、旧ゲートの SUCCEEDED・NOT_NOTIFIED 行と同条件であることは示していない。
- 報告（未検証）: 不足・照合の権限／再送: crates/awop-runner/src/transport/finalizer.rs:229-279 の復旧候補は STARTED または UNKNOWN に限定され、SUCCEEDED は拒否される。一方、再取得された SUCCEEDED 結果の再送経路は送信前の Repository／Remote 実状態照合を行わない。したがって、requirements/09-interface-and-artifacts.md:121 が求める、通知喪失後の実状態確認を経た結果再送について、旧ゲートの成功済み Push と同条件で通常経路を対応づけられない。
- 報告（未検証）: 不足・検証根拠: crates/awop-runner/src/transport/finalizer.rs:1113 の v1_reopen_reconcile_terminal_and_ack は Journal 再開、重複拒否、UNKNOWN の不変性と fixture の拒否・受理を検証する。AWOP-09-02-C2/20261205T071811Z-slot-2-attempt-01.md に成功記録があるが、Commit fixture と UNKNOWN を使い、旧統合ケースの成功済み Push・新 Session・通常 Transport 境界を一体で検証していない。作業ツリーを含む過去の試験結果を固定 object の実行結果として扱えない。

## Follow-up

- 成功済み・未通知 Push を旧実行と新 Session の条件で、現在の権限確認、実 Repository／Remote の照合、保存済み結果の同一性、Git 書き込みなしの再送、受理後の永続状態まで通常経路で成立させる条件を確認する。現状の候補制限と再取得経路のいずれを修正するかは、正式な契約に照らして決める。
- 固定 object と同一の実行対象に対する上記条件の既存成功結果がある場合は、その記録を提示する。現在確認できた既存結果だけでは同条件の置換を証明できない。
