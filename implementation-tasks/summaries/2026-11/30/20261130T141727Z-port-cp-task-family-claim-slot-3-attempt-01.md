# port-cp-task-family-claim 実行Summary

- Task: port-cp-task-family-claim
- Worker: slot-3
- Attempt: 83190afb-6e0c-479a-963a-8c9bbde9e3f9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:17:27.355Z

## 実行結果

判定: 81a55d6には複数子をまとめて受領し、savepointで部分拒否する公開TypeScript関数が存在する。ただし、製品または他のライブラリからの呼び出しは確認できず、直接呼び出しているのは既存テストのみ。HTTP経由の一括受領も確認できない。

## 変更Path

- なし

## 検証

- git grep -n -E 'receiveTaskGroupChildrenInTransaction|child-task-receipt-transaction' 26d9455 -- src tests: srcでは公開関数の定義のみ。単体・結合テストに直接呼び出しがある。
- git grepおよびgit showで81a55d6のsrc、crates/awop-control-plane/src、testsを照合: 公開関数とsavepoint実装、テストからの直接呼び出し、HTTP登録および単一Taskの受領型・永続化経路を確認。テストは実行していない。

## Findings

- 報告（未検証）: 観測: 26d9455のsrc/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:699で公開される関数はreceiveTaskGroupChildrenInTransaction。src全体の関数名とモジュール名の検索では定義以外に参照がなく、通常サービスには接続されていない。tests/unit/awop-06-04-child-task-receipt-transaction.test.tsとtests/integration/awop-06-04-child-task-receipt-transaction.test.tsは直接呼び出す。
- 報告（未検証）: 観測: 81a55d6の同関数はTaskGroupReceiptInput.childrenの配列と子ごとの結果を公開する。同ファイル:611以降は子ごとにclaimTaskInTransactionを呼び、通常の子エラーをREJECTEDに変換する。同ファイル:699以降は対応するPrisma clientでSerializableな外側トランザクションを使う。
- 報告（未検証）: 観測: 81a55d6のsrc/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:363以降とclaim-reservation-transaction-runtime.ts:114以降は、外側トランザクション内の子処理にSAVEPOINT、ROLLBACK TO SAVEPOINT、RELEASE SAVEPOINTを使う。savepoint自体の失敗やトランザクション競合は通常の部分拒否として扱わない。
- 報告（未検証）: 観測: 81a55d6の既存結合テスト:986は失敗した子の巻き戻しと成功した兄弟の保持を、:1050は依存関係による拒否と有効な兄弟の保持を検証する。これはテストによる直接呼び出しであり、製品接続の証拠ではない。
- 報告（未検証）: 観測: 81a55d6のHTTP登録をsrc/app/apiとcrates/awop-control-plane/srcのRouter登録で照合した。Rust側のrunner_session.rs:231は単一Taskの受領を登録し、runner_task_receipt.rs:74のClaimとclaim_reservation.rs:37のReceiptはそれぞれ単一task_idを持つ。runner_task_receipt.rs:381以降はその1件をpersistする。Browser側もbrowser_assignment_change.rs:326で単一Taskをreceive_web_taskに渡す。一括子受領を呼ぶ登録は確認できなかった。
- 報告（未検証）: 提案: 移植要否を判断する際は、テストから直接利用できる公開実装の存在と、製品・他ライブラリに接続された呼び出しの不在を別々に扱う。

## Follow-up

- なし
