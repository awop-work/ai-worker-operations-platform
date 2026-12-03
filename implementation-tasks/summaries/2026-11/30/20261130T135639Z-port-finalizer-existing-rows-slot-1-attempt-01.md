# port-finalizer-existing-rows 実行Summary

- Task: port-finalizer-existing-rows
- Worker: slot-1
- Attempt: adba4695-f759-4c15-884a-1e2d4b217bd5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:56:39.685Z

## 実行結果

指定された Git 版のキュー処理と旧 DB 試験の行を静的に照合した。旧試験で成功する行は Rust の追加条件を満たさず、Session や Execution の変更後の再受領にも差がある。一方、実 DB での移植前後の再現と、Session・Execution を更新する全経路の追跡は未実施のため、照合は部分完了とする。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 26d9455 and 81a55d6: 指定版の実装、DB 試験、migration、認可処理を読み取りで確認。DB 試験は実行していない。

## Findings

- 報告（未検証）: 観測事実 — 旧 C11 DB 試験は、Task を IN_PROGRESS、Execution を RUNNING／IMPLEMENTING かつ元 Runner・Session に結び付け、ALLOWED な Repository Runner Binding と CONNECTED Session を作る。Command の snapshotId は生成するが、その fixture 内に対応する VerificationSnapshot 行は作らない（26d9455: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1174,1190,1199,1216,1239）。enqueue は runner/session 未設定の PENDING 行を生成し、試験では直接 queue API に Execution ID の一致だけを確認する authorizer を渡して、CLAIMED → ACCEPTED → DUPLICATE と DELIVERED 行を確認する（同:1284–1352、src/control-server/persistence/runner-finalizer-command-queue.ts:470–499）。これは HTTP 本番認可を通す試験ではない。
- 報告（未検証）: 観測事実 — 同じ旧 fixture の行を Rust の受領条件に照らすと、Execution の Runner・Session が一致しても、Task が REVIEW／WAITING ではなく、同一 Execution・attempt・repository の ACTIVE Snapshot もないため execution_current を満たさない。ほかの scope 条件が満たされ候補に入る場合、Rust は PROJECT_SCOPE_DENIED で PAUSED とする（81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:239–269,300–330,355–363）。scope 自体が不足する場合はその理由が先に返る。旧の試験結果をそのまま Rust の受領成功の証拠にはできない。
- 報告（未検証）: 観測事実 — PENDING 行は旧実装では generation と状態で先頭 50 件を選び、Binding と渡された authorizer を確認する。Rust は先に Execution の runner_id・runner_session_id が要求と一致する行のみを選び、result_id が NULL、version が整数上限未満であることも要求する（26d9455: src/control-server/persistence/runner-finalizer-command-queue.ts:336–343,569–606；81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:300–307）。したがって Execution が別 Session に更新された場合、旧の認可条件を満たす Session は PENDING 行を受領可能だが、Rust は更新後の Execution に一致する Session だけを候補にする。一致しない Session からは、その行について PAUSED ではなく候補外となる。
- 報告（未検証）: 観測事実 — 期限切れ CLAIMED 行について、旧実装は以前の queue 行の Runner・Session を候補条件にせず、許可された新しい principal で上書きできる。Rust は Execution の現在の Runner・Session に加え、期限切れ queue 行の Runner・Session も要求 principal と一致する場合だけ再受領する（26d9455: src/control-server/persistence/runner-finalizer-command-queue.ts:336–343,607–628；81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:301–305,339–353）。そのため Session を S1 から S2 に切り替え、Execution も S2 に更新しても、S1 が保持する期限切れ行は S2 では候補外である。Rust の既存試験は同一 Session の期限切れ再受領を確認しており、異なる Session への引継ぎを確認していない（同: runner_finalizer_queue_test.rs:284–309）。
- 報告（未検証）: 観測事実 — 初回結果の受領時、旧 queue は CLAIMED・queue 行の Runner／Session・generation・resultId NULL を更新条件とし、期限自体は確認しない。Rust も期限は確認しないが、さらに現在の Task assignee・Task 状態・Execution 状態／Runner／Session／generation・ACTIVE Snapshot を確認する（26d9455: src/control-server/persistence/runner-finalizer-command-queue.ts:693–705,720–743；81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:239–269,429–456）。旧 HTTP 経路も Project Scope 認可を実施するが、その認可は Runner、Session、Membership、permission、Binding 等を読み直し、Execution の現在状態をこの Rust 条件のように照合していない（26d9455: src/app/api/runner/v1/finalizer/delivery/route.ts:67–84、src/control-server/authorization/project-scope-runner.ts:519–535,582–648）。
- 報告（未検証）: 観測事実 — 保存済み結果の再配送は、両版とも現在の認可と queue 行の Runner／Session 等を確認してから同一結果を DUPLICATE とするが、Rust は初回受領用 execution_current より先に重複判定する。そのため、同一 Session が有効で scope が保たれる限り、結果保存後に Task が CANCELING になっても DUPLICATE となり得る。Rust 試験はこの条件を明示する（81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:393–436、runner_finalizer_queue_test.rs:327–348）。旧実装は保存結果の ID と入力 digest を比較し、Rust は加えて保存 payload の resultId と保存 digest 自体の整合性を検査し、不整合なら unavailable とする（26d9455: runner-finalizer-command-queue.ts:706–718；81a55d6: runner_finalizer_queue.rs:415–427）。
- 報告（未検証）: 観測事実 — 旧 DB 試験には継続処理付きの既存行もあり、成功結果の受領で callback が WAITING を返すと continuationHandledAt は NULL のまま、resume で COMPLETED 後に設定される（26d9455: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1355–1430）。旧実装は ACCEPTED と DUPLICATE の両方で成功継続を試し、startup resume も持つ（src/control-server/persistence/runner-finalizer-command-queue.ts:717–718,741–743,766–835）。Rust は成功の ACCEPTED／DUPLICATE の commit 後に recovery を呼び、保存 continuation の検証・定期回復を別途行う（81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:485–507、runner_workflow_finalizer_recovery.rs:23–26,121–189,577–602）。任意 callback を使う旧試験の continuationId だけの payload が Rust で同様に完了するとは確認できない。
- 報告（未検証）: 観測事実 — 旧 Browser DB 試験には通常 enqueue と異なり、commandId を projectId:operationId 形式にせず同期的に DELIVERED 行を直接生成する fixture もある（26d9455: tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:529–571）。Rust の stored_command はその形式を要求するため、この fixture 行への配送は unavailable になる（81a55d6: crates/awop-control-plane/src/runner_finalizer_queue.rs:161–177,399）。これは通常の旧 enqueue が作る行ではなく、試験用直接挿入との区別が必要。
- 報告（未検証）: 未解決 — 上記の Session／Execution 更新後の結果は該当行を前提としたコード上の帰結である。両版の実際の Session 切替・Execution 更新の全経路、旧継続 payload の Rust recovery 完了条件、および同一の専用 DB snapshot を使った実行結果は確認していない。

## Follow-up

- 専用 Test DB で、旧 enqueue が作った PENDING／期限切れ CLAIMED／DELIVERED 行を保持し、Session のみ更新、Execution も更新、Snapshot 無効化、結果保存後の Task 状態変更をそれぞれ再現して両版の応答と行更新を確認する。
- 実際の Session 再接続時に Execution と既存 queue 行を更新する経路、および旧 automatic continuation payload の Rust recovery 対応を追跡する。
