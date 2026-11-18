# error-identity-execution-completion-b-20261117 実行Summary

- Task: error-identity-execution-completion-b-20261117
- Worker: slot-2
- Attempt: 309cf84e-3c00-442c-81bf-52566e4489bb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-17T14:27:54.686Z

## 実行結果

指定の5ファイルを全文確認し、主要な識別ガード、呼び出し元、テスト、関連要件を照合した。単純な native Error への置換で既存動作を保てるラッパーは確認できなかった。一方、admission エラー生成時に上書きされる代入を1件確認した。関連参照の検索は行ったが、全呼び出し元と全テストの精査には至っていない。

## 変更Path

- なし

## 検証

- 指定5ファイルの全文読取、および src・tests の識別子参照検索: 完了。関連する呼び出し元とテストは主要箇所を確認したが、検索結果の全件を精査していない。
- テスト実行: 契約の読み取り専用制約に従い未実施。

## Findings

- 報告（未検証）: 提案: src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts:105 の error.name = "ClaimReservationError" は、同じ関数の112行で "ClaimReservationAdmissionError" に上書きされ、対象 Error はその後に throw されるため削除できる。二つの WeakSet 登録は維持する。tests/unit/version-guard.test.ts:22 の最終 name・stack・両方の識別を確認するテスト、および tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts:398 の両識別テストが関連する。これは不要な代入であり、ラッパー全体の削除を意味しない。
- 報告（未検証）: 観察: cancel-terminal-transaction-contract.ts:52 の発行元ガードは、remote-cancel-handoff-repository.ts:766 で terminal エラーを state conflict に変換し、それ以外を persistence failure に分類する。cancel-terminal-transaction-evidence.ts:38 でも同じ発行済みエラーを再送出する。単純な Error に置き換えると分類が変わる。
- 報告（未検証）: 観察: claim-reservation-transaction-contract.ts:44,90 の二つのガードは、通常の受領エラーと admission 拒否を区別しつつ、admission に両方の識別を与える。web-self-task-receipt.ts:58 は admission の reasonCode と retryAt を返し、通常エラーは conflict、unavailable、rejected に分類する。requirements/06-task-assignment.md:33,43 は受領の原子性と安定した拒否理由・再試行時刻を求める。
- 報告（未検証）: 観察: claim-reservation-transaction-runtime.ts:4 の savepoint failure 識別は、claim-reservation-transaction.ts:707 と task-group/child-task-receipt-transaction.ts:640 で通常の子受領拒否への変換を防ぎ、外側へ例外を伝播する。tests/unit/awop-06-02-claim-reservation-transaction.test.ts:350 は作成・rollback・release 失敗を検査する。単純な Error にすると外側の rollback 経路を区別できない。
- 報告（未検証）: 観察: queue-repository-contract.ts:36,58,65 の admission 発行元と固定 Error 参照は、queue-repository.ts:855,1457 などで認識済みの拒否を保持し、未知の例外を invariant failure に変換する。tests/unit/version-guard.test.ts:31,266 は偽造・別発行元の区別を検査する。
- 報告（未検証）: 観察: waiting-lease-release-policy.ts:56 の発行元ガードは、queue-repository.ts:720 で識別済み stale のみを無視し、同ファイル:1498 と waiting-lease-release.ts:541 では識別済みエラーを保持する。tests/unit/awop-06-06-waiting-lease-release.test.ts:904 は同じエラーの再送出を検査する。requirements/06-task-assignment.md:84 と AWOP-10-35-C15 は停止確認と Lease 解放の境界に関係する。
- 報告（未検証）: 観察: runtime の isTransactionConflict と prismaErrorCode は、claim-reservation-transaction.ts:707 以降で競合の再試行・外側への伝播・一意制約の分類に使用される。単なる Error 判定ではこれらの分岐を維持できない。

## Follow-up

- src・tests の検索で見つかった残りの呼び出し元とテストを個別に精査し、公開動作と認可・rollback 経路の網羅確認を完了する。特に cli-task-receipt-production.ts、task-state-repository.ts、queue-repository.ts の残りの catch、および cancel-terminal-transaction-input.ts の retry 判定を確認する。
- waiting-lease-release-policy.ts の入力別名について、全利用者と契約上の必要性を照合してから削除可否を判断する。今回の証拠だけでは安全な削除を確定できない。
