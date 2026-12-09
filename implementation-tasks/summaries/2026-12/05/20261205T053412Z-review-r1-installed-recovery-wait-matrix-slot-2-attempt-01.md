# review-r1-installed-recovery-wait-matrix 実行Summary

- Task: review-r1-installed-recovery-wait-matrix
- Worker: slot-2
- Attempt: 3aa418a1-e609-41b9-b17b-190205004ca0
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T05:34:12.745Z

## 実行結果

指定範囲で旧TS 84ab9b8の照合器とinstalled host、現行Rustのsession・受領ゲート・CLI再開を比較した。Rustにはcheckpointがない場合にCLI受領・再開がJournalの待機検証を通らない経路があり、checkpointが残る通常復旧は証拠が揃っても明示的なCLI再試行を待つ。一方、旧installed serviceのscheduled reconnect呼び出し元と旧明示resumeの全経路は指定範囲内で追跡し切れなかったため、完全な行列とは判定しない。

## 変更Path

- なし

## 検証

- 指定範囲のソース、固定commit 84ab9b8、Ticket、要件の読み取り: 完了。テスト、サービス接続、状態変更は実行していない。

## Findings

- 報告（未検証）: 基準: requirements/05-local-runner.md:119-125は再接続後にCheckpoint、Worktree、操作履歴と旧処理の安全性を照合することを要求する。requirements/06-task-assignment.md:90-100は再開可能になったWAITING Taskについて、明示的な再開を要求する。
- 報告（未検証）: 経路と報告: runner@84ab9b8:src/runtime/main.ts:719-729は接続後にreconcileを呼び、IDLEまたはRESUMED以外ではTask hostを開始しない。runner@84ab9b8:src/runtime/remote-cancel-production-host.ts:1646-1662は照合中にavailabilityを閉じる。runner@84ab9b8:src/recovery/reconnect-reconcile.ts:164-183はWAITING時に受領とFinalizerを閉じ、設定されたwaitingStateへ保存を試みる。保存成功や外部送信はこのコードだけでは保証されない。
- 報告（未検証）: 現行Rust: crates/awop-runner/src/runtime.rs:1356-1376で新sessionをattachし、runtime/commands.rs:399-405のアイドル受領前にSessionReceipt::reconcileを通す。runtime.rs:305-334はcheckpointがある間availabilityを閉じ、CANCELEDの場合だけ自動cleanupを試み、それ以外はfalseを返す。通常の復旧理由をこの経路から送信する処理は確認できない。CLI resumeではruntime/task_cli.rs:124-141,279-284,350-361が検証エラーをローカルのWAITING JSONとして返す。別のWAITING送信ループはruntime.rs:1211-1245にあるが、復旧検証エラーをそこへ登録する経路は確認できていない。
- 報告（未検証）: Checkpoint不正・checksum不一致: 旧照合器はrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:222-270でWAITINGとし受領を閉じる。Rustもcrates/awop-runner/src/recovery/local.rs:75-80で拒否し、checkpointが残る間は受領を閉じる。安全性は同等。修復後、Rustの通常checkpointは自動再開されずCLI resumeの再試行が必要。旧installed serviceで修復後に自動再照合されるかは未確認。
- 報告（未検証）: Journal不一致・未完了操作: 旧照合器はrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:324-343,536-572で旧Execution停止とJournalを照合し、対象Executionの未完了Command/Testを再実行候補にする。Rustはcrates/awop-runner/src/recovery/local.rs:280-337で停止証拠と保存済み操作snapshotを照合し、不一致ならCLIにWAITINGを返す。checkpointが空でもservice受領ゲートはruntime/execution.rs:125-142とrecovery/reconnect.rs:16-28で非終端Journalを拒否し、後のポーリングで再評価する。
- 報告（未検証）: 重要な経路差: checkpointが空の場合、crates/awop-runner/src/runtime/task_cli.rs:279-285,325-342はRecovery::readのNoneを受けてReceiveまたはResumeへ進み、同ファイル:399-404でclaimを送信する。このCLI経路にはserviceのreconciled_for_claimやjournal_is_idleの呼び出しがない。runtime.rs:1111-1129からinstalled CLIに到達するコード上の経路があるため、非終端Journalや旧ownerが存在するままControl Planeへclaimを送る可能性がある。Control Planeの拒否、後段の実行阻止、実際の発生条件は対象外のため未検証であり、実行されたと断定しない。
- 報告（未検証）: 旧Executionが活動中または停止証拠不足: 旧TSはrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:324-333で停止観測が失敗するとWAITING。Rustもcrates/awop-runner/src/recovery/local.rs:280-296で現在のcheckpointに結び付いた停止証拠がなければ拒否する。どちらも安全側だが、Rustは証拠が後から揃っても通常復旧の自動resumeはせず、CLI再試行を待つ。
- 報告（未検証）: 旧session・restore generation: 旧TSはrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:276-306,966-1007でidentityとsession回転を検証する。Rustはcrates/awop-runner/src/recovery/local.rs:93-110でRunner、登録済みgeneration、checkpoint generation、新sessionを照合する。両者とも一致しない証拠では受領・再開を閉じる。Rustでは有効な新session後もcheckpointが残る通常復旧は明示resume待ち。
- 報告（未検証）: Remote操作が未確認: 旧TSはrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:344-372,690-696でremote観測とGit操作照合を行い、未確認をWAITINGにする。Rustのinstalled CLI検証はcrates/awop-runner/src/recovery/local.rs:328-335で現在のunconfirmedExternalが空でなければ拒否する。この検証内ではremote再観測を行わないため、Journal側の証拠が変わらなければ再試行しても待機する。別のmaintenance経路が証拠を更新できるか、更新後のsnapshot照合が通るかは実行検証が必要。
- 報告（未検証）: Worktree証拠不足: 旧TSはrunner@84ab9b8:src/recovery/reconnect-reconcile.ts:308-321でWorktreeとcheckpointの一致を要求する。Rustはcrates/awop-runner/src/recovery/local.rs:171-183,207-221,226-275で一意のbinding、Worktree観測、Git状態を要求し、CLI resumeの前後に再検証する。両者とも証拠不足を拒否する。Rustは証拠修復後に明示resumeの再試行が必要。
- 報告（未検証）: 旧TSの自動再開は条件付き: runner@84ab9b8:src/recovery/reconnect-reconcile.ts:375-382,700-727は照合成功後にexecutionResume portへ新Executionの認可を求める。しかしinstalled hostの既定portはrunner@84ab9b8:src/runtime/remote-cancel-production-host.ts:1218-1221でundefinedを返す。注入された実装とscheduled reconnectの実行可能性を確認せずに、旧installed serviceが自動再開すると断定できない。
- 報告（未検証）: 次のグループ検証候補: crates/awop-runner/src/runtime/task_cli.rs:603のcli_task_claim_composes_receive_resume_replay_and_rejectionはCLI claimと再開応答の共通入口、crates/awop-runner/src/runtime/lease_checkpoint.rs:387以降は停止証拠・Journal・Worktree・旧checkpointの共通fixture、crates/awop-runner/src/runtime/commands.rs:1580のclaim受領fixtureはserviceゲートの共通入口。旧比較にはrunner@84ab9b8:tests/unit/awop-05-09-reconnect-reconcile.test.tsとtests/unit/awop-07-12-r6-production-host.test.ts:226を利用できる。これらの存在は今回のケースの実行成功を意味しない。

## Follow-up

- 旧installed serviceのscheduled reconnect呼び出し元と明示resumeの全経路を確定するため、対象となる旧transport・execution側ファイルの読み取り範囲を指定する。
- 次の実装・検証では、checkpointなしの非終端Journalを伴うCLI Receive/Resume、checkpoint修復後の再試行、remote証拠変更後の再照合、旧owner解放後の受領を共通fixtureで確認する。
