# control-conflict-snapshot-error-review-20261109 実行Summary

- Task: control-conflict-snapshot-error-review-20261109
- Worker: slot-1
- Attempt: 5dadf383-9161-4504-a766-86087ed74a25
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T12:11:20.265Z

## 実行結果

読み取り専用のソースレビューでは、Conflict SnapshotのカスタムError familyを内部の明示的な失敗結果と組み込みErrorに置き換える方針は成立しそうです。ただし、全経路の応答と診断の照合、および変更後の動作検証は完了していないため、製品挙動を維持できると確定はできません。対象ファイルのSHA-256は指定値と一致しました。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/conflict/conflict-snapshot.ts: 指定された82db7cfa0e64016185772b99f768591fe80a5d3d7ed3b9d2d8dfd678a08a2dbcと一致。
- ソース、指定要件、Ticket、指定テストの読み取りと参照検索: 実施。テスト、DB、ネットワークへの接続やコード変更は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/conflict/conflict-snapshot.ts:25 と :94 では7種類のcode、固定message、任意fieldを持つErrorを作成し、identity registryで識別する。:812 と :828 の両境界は既知Errorを再送出し、その他の例外を詳細を含まないREAD_FAILEDに変換する。compareConflictSnapshotsも同じ検証ヘルパーを使うため、読取関数だけを変更して終わりにはできない。
- 報告（未検証）: 観察: production内の直接呼び出しは、conflict/conflict-decision-application.ts:1270、persistence/task-plan-workflow-admission.ts:168,221、persistence/task-assignee-repository.ts:203,219。独立transaction版readConflictSnapshotのproduction呼び出しは指定src範囲で見つからなかった。Decision再検証はsnapshot失敗を許可結果に変換せず呼び出し元へ伝播する。
- 報告（未検証）: 観察: Plan admissionはPlan作成と同じtransactionで実行され、失敗はpersistence/task-plan-repository.ts:205 とpersistence/task-plan-repository-storage.ts:96を経由して通常unavailableへ変換される。diagnosticはtask-plan-workflow-admission.ts:101の固定step等で、snapshotのcode、field、messageを記録しない。Assignmentはtask-assignee-repository.ts:235でtransaction外に出た未知エラーをTASK_ASSIGNMENT_UNAVAILABLEに変換し、対応routeは503を返す。
- 報告（未検証）: 観察: Decision再検証の間接利用にはClaim、子Task receipt、Runner receipt／resume、WAITING再開確認がある。claim-reservation-transaction.ts:703はtransaction失敗後に既知競合等を判別し、その他をpersistence errorにする。child-task-receipt-transaction.ts:473は既知familyだけのcodeとmessageを使い、未知は固定persistence errorとする。waiting-task-authoritative-state.ts:488は再検証の例外を捕捉してnullを返す。Runnerのcli-task-receipt-production.ts:548には汎用code読取があるが、snapshotのcodeは列挙対象外でUNKNOWNになる。
- 報告（未検証）: 観察: 汎用code利用も存在する。task-plan-repository-storage.ts:86はP2002を、request/request-api.ts:420もP2002を特別扱いする。snapshotのREAD_FAILEDへの正規化を除去して生のPrisma例外を伝播させると、応答分類や競合処理が変わり得る。snapshot固有codeを直接参照するproduction consumerは検索範囲では見つからなかったが、全間接経路の応答までは照合しきれていない。
- 報告（未検証）: 観察: 指定integration testsはisConflictSnapshotReadError、code、fieldを直接検証する。欠損TaskはREQUIRED_VERSION_MISSING／task、削除NodeはREFERENCE_DELETED／mapNodeとして区別される。C1 Ticketは必須Version欠損時の部分入力禁止、C2 TicketはProject境界と欠損・削除の検出を要求する。要件07の10.3はProject IDを比較のハード境界と定める。
- 報告（未検証）: 提案: 検証ヘルパーから内部の閉じた失敗結果を明示的に返し、呼び出し側で伝播させる。公開読取境界と比較境界で結果を固定文言の組み込みErrorに変換し、予期しない例外は従来どおり固定のread-failed文言に正規化する。codeやmessageの文字列一致だけで未知例外を既知の安全な失敗と判定しない。必要な区別は内部結果に保持し、入力検証・Project条件・transaction境界は維持する。この案はcustom decorated Errorとidentity registryを不要にするが、既存の内部code、field、identity契約を変更するため、integration testsの更新が必要。
- 報告（未検証）: 未解決: 明示的失敗結果への変更範囲は、深いヘルパー呼び出しとcompareConflictSnapshotsを含めて見積もる必要がある。削除／欠損の区別を外部に公開する必要性や、全間接route・診断でErrorのmessageまたはcodeが観測されないことは、このレビューだけでは確定できない。
- 報告（未検証）: 検証提案: in-processでは両読取境界について無効ID、必須Version欠損、Project不一致、削除・欠損参照、関係不整合、未知例外と偽装されたcodeを検証し、部分snapshotや生のDB詳細が返らないことを確認する。既存のPlan admission、Decision recheck、assignment、receipt／resumeのテストで失敗時の固定応答、診断、transaction rollbackを確認する。
- 報告（未検証）: 最終の実DB検証提案: 指定された両integration suiteで同一Projectの正常読取、cross-project拒否、欠損／削除参照、revision更新比較を確認する。加えて、Plan admissionまたはassignment／receiptのtransaction内でsnapshot読取失敗を発生させ、先行するPlan、Queue、Decision、Claim等の書込みがrollbackされることを専用Test DBで確認する。これらは最終の一括検証に予約されており、今回実行していない。

## Follow-up

- 残る間接呼び出しのtransaction ownerからroute応答まで、および汎用diagnosticの全到達経路を照合してから、製品挙動の同等性を確定する。
- 実装時に内部APIのcode・field・identityを削除する影響を指定integration testsで明示的に更新し、最終の専用DB検証でrollbackとProject隔離を確認する。
