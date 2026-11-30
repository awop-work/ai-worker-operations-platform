# test-audit-control-plane-batch-037 実行Summary

- Task: test-audit-control-plane-batch-037
- Worker: slot-3
- Attempt: 9ecc371a-baac-42ed-9d49-22455ef8480e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:54:49.712Z

## 実行結果

静的調査の結果、対象は19件の静的test宣言、実行時登録19件、動的登録0件。主分類はA 17、U 1、D 1、B/C/E/F 0。価値と実行状態は重なり、全19件は確認したCI経路では本体が実行されない。テスト実行はしていない。基準commitは指定された926772ffe2e8b13644de942190671860012db6c7であり、現在HEADとの照合はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象test、package.json、CI workflow、DB gate登録・runner、関連unit test、requirements: 実施。テスト・コマンド実行なし。CIの実行有無は設定からの推論。

## Findings

- 報告（未検証）: 共通根拠: 以下の行番号はすべて control-plane の tests/integration/awop-09-08-artifact-storage.test.ts。各testは独立した静的宣言で、fixture内のforループはデータ作成用でありtest登録ではない。展開パラメータはない。Aは実PostgreSQL上の永続化・トランザクション・スコープ・回復の境界に着目した保持推奨で、同じロジックの単体テストが存在しないという主張ではない。Volumeは実ストレージではなくMapを用いた代替実装。
- 報告（未検証）: CI実行状態: package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:98-110、および scripts/quality/database-gate-test-paths.ts:4-9,109-123 によりregularは登録済みDB gateを除外したcompiled testを発見する。対象はDB gate登録に見当たらずregularで発見されるが、.github/workflows/ci.yml:33-39 はRUN_DATABASE_INTEGRATION=0を指定し、対象:23,122-123,408-416により19件すべてskipされる。PR用critical gate一覧（ci.yml:68-105）にも、workflow_dispatchのfoundation/workflow/product gate登録にも対象は見当たらない。これは現行CI上の非実行というD相当の実行状態であり、A/Uの価値分類と重複する。専用ローカルDBでの任意実行は可能であり、到達不能なテストとは断定しない。
- 報告（未検証）: 408 D — dedicated integration requires the loopback awop_test database: opt-in時のみURL検査を実行し、無効な専用DB設定を失敗させるガード。現行CIではopt-inされないためskip。設定診断上の価値とCI非実行は別。
- 報告（未検証）: 414 A — stores Artifact Metadata and encrypted body in separate boundaries: 実DBのproject/task/ATTACHEDと模擬Volumeのbody、および復号読み出しを同時に検証。単体代替 tests/unit/awop-09-08-artifact-storage-contract.test.ts:653 はfake DBであり同じ永続境界ではない。
- 報告（未検証）: 445 U — R10 does not write a Volume body when the staging transaction faults: cleanup transactionをProxyで即時失敗させ、store unavailable、putなし、body/metadata/recovery不在を検証。単体 tests/unit/awop-09-08-artifact-storage-contract.test.ts:1765 は類似のstaging作成失敗と同じ観測値を検査するが、注入箇所が異なりDB側保証を残して削除可能かは未確認。B/Eと断定しない。
- 報告（未検証）: 491 A — R10 commits a normal owner outside the active cleanup fence: 実DBにCOMMITTED、完了時刻、retryなし、cleanup一覧から除外、ATTACHED metadataとbodyを検査。
- 報告（未検証）: 530 A — R10 rolls back Metadata after the body put and completes durable compensation: 実transactionを意図的にrollbackし、エラー、body削除、metadata不在、cleanup COMPLETEDを検査。
- 報告（未検証）: 581 A — R10 restart reconciles STAGING according to committed Metadata presence: metadataを削除しSTAGINGへ戻した後、新repositoryが一覧・復旧しbodyを削除してCOMPLETEDを永続化する経路。
- 報告（未検証）: 638 A — R10 restart preserves a staged body when committed Metadata is present: STAGINGと既存metadataを設定し、retryがCOMMITTEDに戻してbodyを削除しないことを検査。581とはmetadataの有無と結果が異なる。
- 報告（未検証）: 685 A — rejects Project-crossing Task references and reads: 他projectのtaskを指定したcreateがscope violation、他projectからのreadがnullとなる2境界を検査。
- 報告（未検証）: 717 A — rejects a Project quota overflow without automatic deletion: 実DBに既存サイズを入れ、1 GiB超過の拒否、追加metadata不在、Volumeに新bodyなしを検査。既存bodyの保持そのものはこのfixtureでは直接検査しない。仕様根拠 spec requirements/09-interface-and-artifacts.md:210。
- 報告（未検証）: 764 A — persists retention state, retains failed bodies, and retries from durable timestamps: 再生成repositoryで保持日時・理由を読み、削除失敗時のbody保持とDB上のretry日時、偽入力を無視した早期retry拒否および期限後の状態遷移を検査。
- 報告（未検証）: 863 A — rejects cancel after DELETE_FAILED removes the body and reconciles on retry: 削除後ack失敗でbodyがない場合のcancel拒否、DBの失敗状態保持、期限後retryと二重削除せずDELETEDへの収束を検査。
- 報告（未検証）: 951 A — R9 durably records Volume read and verification uncertainty: 削除前read失敗と削除後確認read失敗を1ケース内で検査し、各失敗audit結果・retry日時・実DB状態とbody有無を確認。
- 報告（未検証）: 1045 A — R9 keeps DELETE_FAILED durable across retry read and delete faults: 初回削除失敗、retry時read失敗、失敗状態から直接delete拒否、再retry後の再削除失敗とDB日時を検査。
- 報告（未検証）: 1151 A — keeps DELETE_FAILED unchanged when Volume read fails during cancel: cancel時read失敗でエラーと状態・version・updatedAt・retryAt不変を確認し、その後の正常cancelでATTACHEDに戻す。
- 報告（未検証）: 1228 A — resets an ATTACHED retention start when a reference is restored: 保持期間開始日時の永続化、参照復帰による消去、再解放日時の設定を実DBで検査。
- 報告（未検証）: 1295 A — reconciles an absent body after the finalization transaction fails: body削除後の実transaction rollbackでmetadataがPENDINGのまま残り、再実行時は二重削除なしにDELETEDとなりmetadataが維持されることを検査。
- 報告（未検証）: 1393 A — R6 retries durable rollback cleanup across Volume and database faults: create rollback後のVolume削除失敗、期限後再失敗、body削除後のDB finalization失敗、再回復によるCOMPLETEDとauditイベント列を検査。
- 報告（未検証）: 1542 A — R8 rejects re-share while cleanup ownership is active: rollback後のDELETE_FAILED所有権が同一IDの再createを拒否し、他projectのretryCleanupもnullとなりbodyと所有権を保持することを検査。
- 報告（未検証）: 1623 A — R8 does not delete a body when cleanup finds committed Metadata: DELETE_FAILED cleanupと既存metadataの競合で削除を抑止し、失敗理由、次回retry日時、DB状態、auditイベントを検査。638のSTAGING再調整とは入力状態と期待結果が異なる。
- 報告（未検証）: 留保: A判定は個々の実DB境界の価値に基づく。unitの類似ケースとの詳細な代替可能性や他のDBテスト全体での厳密な一意性は証明しておらず、分類は削除承認を意味しない。実行結果、CI履歴、現HEADは未確認。

## Follow-up

- なし
