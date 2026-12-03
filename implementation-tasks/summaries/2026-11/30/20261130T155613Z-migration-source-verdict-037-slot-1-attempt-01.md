# migration-source-verdict-037 実行Summary

- Task: migration-source-verdict-037
- Worker: slot-1
- Attempt: 874f4b45-d7b5-401c-870c-4a74774463f5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:56:13.584Z

## 実行結果

固定版の旧15ファイルと配布Rust側の一部を照合した。Queueの順序と競合判定には具体的な差がある。残りは重要な分岐、失敗時の副作用、または呼出元の照合が完了していないため、対応確認を断定せず保留とした。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両方がcommitであることを確認。
- git show / git grep at 26d9455 and 81a55d6: 固定版ソースを読み取り比較。製品・テストの実行や変更はしていない。Gitは一時キャッシュ作成の権限警告を出したが、参照したコマンドは結果を返した。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/task-assignment/cli-task-read.ts:97 | 配布:crates/awop-control-plane/src/runner_task_read.rs:91 | 旧はprincipalとrequestのRunner・user・session・generationを照合し、query例外をTASK_READ_UNAVAILABLEへ変換する。Rustのhandleとprojectionsは存在しrunner_session.rs:203からルート接続されるが、認証不一致とquery失敗の応答を全分岐で照合する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/task-assignment/cli-task-receipt-production.ts:50 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:288 | 旧はclaimとwaiting resumeのトランザクションを構成する。Rustは認証、replay、RESUME、eligibility、persist、workflow保存を実施しrunner_session.rs:231に接続されるが、旧のreplay・resume・失敗時の副作用を個別に照合する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/task-assignment/cli-task-receipt.ts:121 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:288 | 旧はprincipal、result ID、binding、assignee、sessionを検証しmutation結果を返す。Rustにもownerとbindingの検査があるが、session不一致時の応答とresult ID生成を確認する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/task-assignment/cli-task-waiting-state.ts:71 | 配布:crates/awop-control-plane/src/receipt_waiting_admission.rs:100、crates/awop-control-plane/src/runner_task_events.rs | 旧は複数のネスト位置からWAITING理由を読み、矛盾を拒否し、4理由を固定の公開waitingInfoに変換する。Rustのwaiting再開条件は確認できたが、イベント入力の各別名、矛盾拒否、4種類の永続化経路の証拠が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/task-assignment/eligibility-facts.ts:3 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:181 | 旧はproject、membership、permission、dependency、map、queue、runner、binding、adapter、slotを個別に判定する。RustのSQLにはmembership、permission、依存、map、queue等があるが、adapterと全scope・version条件の対応を確認する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/task-assignment/eligibility-input-predicate.ts:204 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:181、crates/awop-control-plane/src/claim_reservation.rs:168 | 旧は複数の観測versionと適格条件を評価する。Rustはトランザクション内で状態を読み、task・queue versionをpersistへ渡すが、全versionの競合条件とconflict再検査を照合する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/task-assignment/eligibility-reasons-contract.ts:120 | 配布:crates/awop-control-plane/src/runner_task_read.rs:143、crates/awop-control-plane/src/runner_task_receipt.rs:181 | 旧はversion・predicate・conflict・admissionの理由、解除条件、次の担当者を投影する。Rustに条件と拒否理由の投影はあるが、全理由コードと複数理由の提示を照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/task-assignment/implementation-done-fact-repository.ts:546 | 配布:crates/awop-control-plane/src/browser_integration_confirm.rs:223、crates/awop-control-plane/src/workflow.rs:124 | 旧は確認内容と最新状態を再検証し、human gateを同一transactionで確認してTaskを更新しauditを記録する。Rustにも確認処理とcompletion判定があるが、競合・再検証失敗時の更新とauditの原子性を追跡する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/task-assignment/queue/queue-admission.ts:3 | 配布:crates/awop-control-plane/src/assignment.rs:303、crates/awop-control-plane/src/claim_reservation.rs:146 | 旧はHEAVY・SAFETYとproject・service等の容量を扱う。Rustにpolicyとadmission評価があり受領経路から呼ばれるが、全operation、資源、拒否詳細、safety処理の呼出経路を照合する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/task-assignment/queue/queue-contract.ts:21 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:519、crates/awop-control-plane/src/runner_task_read.rs:189 | 旧はqueue状態、依存・conflict、待機理由とread modelを定義しconflict投影を検証する。Rustにqueue読取はあるが、旧read modelの各状態・理由と不正投影拒否を確認する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/task-assignment/queue/queue-heavy-execution-slots.ts:84 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:251 | 旧はSTARTING・RUNNINGとlease未解放のWAITINGを占有扱いし、capacityと不正入力を検証する。Rustのslot_is_freeもこれらの占有を確認しreceiveから呼ばれるが、任意capacityと不正・矛盾状態の扱いを照合する必要がある。
- 報告（未検証）: 12 | 一部欠落 | 旧:src/control-server/task-assignment/queue/queue-ordering.ts:154 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:222、crates/awop-control-plane/src/runner_task_read.rs:221 | 旧はenqueuedAt・sequence・taskId順で直接競合する先行Taskだけを待ち、READ同士は競合しない。Rustの受領と読取はproject内のQUEUED先頭をsequence・queue_entry_id順に選ぶため、非競合の後続Taskも先頭待ちとなり、旧の競合別FIFOと並び順は一致しない。dashboardの表示順はbrowser_dashboard.rs:527にある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/task-assignment/queue/queue-repository-contract.ts:12 | 配布:crates/awop-control-plane/src/assignment.rs:369、crates/awop-control-plane/src/claim_reservation.rs:18 | 旧はscope・invariant・waiting resume・admission失敗とdispatch契約を定義する。Rustには容量拒否とreceipt失敗型があるが、各失敗の呼出元への伝播とdispatch契約の対応を確認する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/task-assignment/queue/queue-repository-operations.ts:194 | 配布:crates/awop-control-plane/src/request_initial_plan_store.rs:206、crates/awop-control-plane/src/runner_task_receipt.rs:222 | 旧はrestore時の失効、候補選択、handoff、未claim回復、enqueue・末尾requeueを実装する。Rustにqueue作成と受領時の候補選択はあるが、失効・回復・requeueと失敗時のDB副作用の対応証拠が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/task-assignment/queue/queue-repository.ts:1084 | 配布:crates/awop-control-plane/src/assignment.rs:128、crates/awop-control-plane/src/runner_finalizer_queue.rs | 旧はdurable heavy操作を拒否し、dequeue・dispatchで復旧とsafety handoffを扱う。Rustのfair_project_selectionは確認した検索範囲ではテストからのみ呼ばれるが、旧repository全体とsafety dispatchの通常起動経路を照合する必要があり、実装全体を試験限定とは断定できない。

## Follow-up

- 保留項目について旧実装の全分岐、配布RustのDB mutationと失敗時の副作用、通常起動からの呼出経路を引き続き照合する。
