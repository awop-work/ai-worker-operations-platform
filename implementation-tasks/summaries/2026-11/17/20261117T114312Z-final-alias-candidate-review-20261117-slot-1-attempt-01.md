# final-alias-candidate-review-20261117 実行Summary

- Task: final-alias-candidate-review-20261117
- Worker: slot-1
- Attempt: f0b22058-106f-4e83-a748-8064bacd02aa
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-17T11:43:12.365Z

## 実行結果

指定された3つのエイリアス削除を現行ソース、テスト、関連要件と照合した。具体的な回帰は見つからなかった。

## 変更Path

- なし

## 検証

- パッチ、src、tests、関連requirementsの静的照合: 完了。依頼の制約に従い、パッチ適用、テスト、型検査、外部接続は行っていない。実行時のモジュール初期化は未検証。

## Findings

- なし

## Follow-up

- 確認事実: 削除対象のreservation aliasはsrc/control-server/persistence/worker-task-proposal-reservation.ts内だけで宣言されている。同名の実利用定数はsrc/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-contract.tsで別に定義され、tests/unit/awop-04-03-r4-durable-proposal-reservation.test.tsもそちらを参照する。
- 確認事実: src/control-server/api/internal-api-auth.tsの旧aliasは@awop/protocol/runner-apiのINTERNAL_API_INVALID_REQUEST_CODEをそのまま参照しており、パッチ後も同じ値をfixedErrorに渡す。拒否理由を区別しない説明もdenied関数に移される。tests/integration/awop-09-01-auth-scope.test.ts:388には既存のコードとメッセージの期待値がある。
- 確認事実: 通知喪失の3箇所は、従来aliasが参照していたsrc/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:34の同じ定数を直接参照する。tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:372と:457は理由コードと再試行抑止を確認している。静的に追跡した依存関係では新たな初期化時の循環参照は確認されず、定数参照は関数実行時に行われる。
- 確認事実: パッチは定数参照とexportの整理に限られ、Transaction、retry、認可の分岐を変更していない。実行による検証は行っていない。
