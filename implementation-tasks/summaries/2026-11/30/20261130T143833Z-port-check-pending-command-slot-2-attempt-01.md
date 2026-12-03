# port-check-pending-command 実行Summary

- Task: port-check-pending-command
- Worker: slot-2
- Attempt: ca1df1aa-e9c6-46c8-86ae-4ecc66f8f4c2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:38:33.939Z

## 実行結果

旧保存命令の replay API は通常配送に接続されておらず、両版の通常配送は別の claim 経路を使う。Rust の再接続後は旧 Session に結び付いた命令を新 Session の claim 候補にせず、条件を満たす再開では新 Execution と新命令を作る。通常配送から失われた操作の網羅的な確定には、対象操作と受入条件の追加照合が必要。

## 変更Path

- なし

## 検証

- 指定された src、crates/awop-control-plane、tests、prisma の静的調査: 実装と既存試験を読み取り、呼び出し元と SQL 条件を照合した。テストは実行していない。

## Findings

- 報告（未検証）: 【観察】旧 CommandReplayRepository の read、listUnnotified、replay は src/control-server/persistence/command-outbox/command-replay-repository.ts:300 に実装される。指定された src と tests の検索では、この factory の実呼び出し元は同ファイル内の transaction-bound wrapper のみで、通常配送への接続は見つからなかった。基礎 outbox の read は別途、Cancel の既存操作確認と Result safety 処理で使われる（src/control-server/task-assignment/queue/queue-repository.ts:444、:631）。
- 報告（未検証）: 【観察】旧 listUnnotified は Project 単位で PENDING・SENT を作成日時、sequence、commandId 順に返し、Session・Generation 等は任意の絞り込みである（src/control-server/persistence/command-outbox/command-outbox-repository-mapping.ts:316、command-outbox-contract.ts:22）。旧 replay は PENDING・SENT、保存された identity、現在の Execution・Session・Restore Generation の一致を要求し、identity 衝突時は Audit を記録する。成功時は保存行を返す機能であり、それ自体は配送や状態更新を行わない（command-replay-repository.ts:163、:369）。
- 報告（未検証）: 【観察】旧通常配送は task transport が claimNext を呼び、Runner・Session・Generation が Execution と outbox の双方に一致する PENDING または再試行期限を過ぎた SENT を選び、認可後に SENT と sentAt を更新する（src/control-server/runner-transport/task-transport.ts:1138、:3705、src/control-server/persistence/command-outbox/command-outbox-delivery.ts:200）。したがって、汎用 replay API の存在だけを再接続時の通常配送機能とみなせない。
- 報告（未検証）: 【観察】Rust の /api/runner/v1/commands/claim も同一 Runner・Session・Generation の PENDING または30秒経過した SENT を最大32件、同じ順序でロックする。ただし Task に Repository がちょうど1件必要で、__awop_queue を持つ行を除外し、Cancel STOP を優先レーンで先に探索する。lease、権限、現行 Generation 等の確認と payload の再構成が成功した行を SENT に更新する（crates/awop-control-plane/src/runner_task_command_claim.rs:25、:89、:218、:319、crates/awop-control-plane/src/lease_store.rs:103、crates/awop-control-plane/src/runner_lease_command.rs:467）。
- 報告（未検証）: 【観察】Rust の再接続は既存 CONNECTED Session を CLOSED にし、新しい Session ID の行を追加するだけで、旧 outbox や Execution の Session を付け替えない（crates/awop-control-plane/src/runner_session.rs:363）。そのため旧 Session の PENDING・SENT 命令は新 Session の通常 claim から外れ、DB 行はその処理では残る。旧 TS の claim も同じ Session の一致を要求するため、この事実だけでは Rust 移植による新規回帰とは確定できない。
- 報告（未検証）: 【観察】条件を満たす WAITING Task の明示的な再開は旧 Session と解放済み Lease 等を検証し、新 Execution、状態履歴、新 Session・現行 Generation の PENDING START を追加する（crates/awop-control-plane/src/runner_task_resume.rs:88、:121、:190、:221）。Restore 時は旧 Generation の PENDING・SENT・ACKNOWLEDGED outbox 行を INVALIDATED に更新して履歴を残す（crates/awop-control-plane/src/restore.rs:124）。
- 報告（未検証）: 【観察】offline Cancel の safety marker は旧 Session が接続中でなければ STOP を新規作成せず、marker を残す（crates/awop-control-plane/src/cancel_safety_outbox.rs:66、:149）。一般の workflow Result 復旧は保存済み Evidence を基に継続処理を再実行する別経路であり、旧命令の汎用 replay ではない（crates/awop-control-plane/src/runner_workflow_recovery.rs:94、crates/awop-control-plane/src/runner_task_command_claim.rs:293）。
- 報告（未検証）: 【既存試験】旧 outbox の再起動後 read・list は tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:197 と tests/integration/awop-09-02-C0-durable-command-outbox.test.ts:243 にある。Rust の Session 接続試験は crates/awop-control-plane/tests/runner_session_http.rs:36 にあるが、これらの参照だけでは旧 Session の個々の命令種別について再接続後の配送結果を証明できない。

## Follow-up

- 【未解決】通常配送から失われた操作を列挙し移植回帰と判定するには、対象命令種別ごとに旧版の生成・認可・payload 条件と Rust の候補条件を照合し、特に複数 Repository、offline Cancel、旧 Session の PENDING・SENT を対象に既存の実DB試験を確認する必要がある。指定された read scope 外の正式要件・受入条件は確認していないため、これらの挙動を仕様違反とは断定しない。
