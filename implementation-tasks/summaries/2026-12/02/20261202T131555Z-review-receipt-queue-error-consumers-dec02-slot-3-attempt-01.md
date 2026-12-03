# review-receipt-queue-error-consumers-dec02 実行Summary

- Task: review-receipt-queue-error-consumers-dec02
- Worker: slot-3
- Attempt: a3c71ae6-74f5-48b2-b35e-67ae0b79cc84
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:15:55.224Z

## 実行結果

固定版の主要な受領・送信箱・結果保存経路を追跡した。4ファイルすべてについて通常入口からの完全な対応とRust側の同条件試験を確認できていない。

## 変更Path

- なし

## 検証

- queue-repository-contract.ts の固定版参照調査: 旧26d9455の queue/queue-repository.ts:855,1457,1498 は発行済みエラーを再送出し、persistence/task-plan-repository-storage.ts:97 は admission エラーを保持する。公開応答への変換とRust側の同条件試験は未確認。公開比較として runner-state-lock-and-list.md:46,50 に受領・依存条件のHTTP比較があるが、個々のqueueエラーとの対応は未実測。
- claim-reservation-transaction-contract.ts の固定版参照調査: 旧 cli-task-receipt-production.ts:497 は競合等を REJECTED の OPERATION_CONTENT_MISMATCH、EXECUTION_NOT_RESUMABLE、OPERATION_STALE、QUEUE_FULL に変換。web-self-task-receipt.ts:56 は conflict、unavailable、receipt rejected に変換し、child-task-receipt-transaction.ts:639 は子ごとの拒否と集計を返す。Rust公開受領は runner_task_receipt.rs:288,424,431、永続化は claim_reservation.rs:78,170、容量試験は同:495。receipt-replays.tsv と receipt-concurrency.tsv は公開HTTP実測。子タスクの対応経路は未確認。
- command-outbox-repository-contract.ts の固定版参照調査: 旧 claim-reservation-transaction.ts:716 と claim-reservation-waiting-resume.ts:814 は identity conflict を受領側エラーに変換。command-result-repository-support.ts:106 は scope違反を結果保存側のscope違反、他をstore failureに変換する。Rust公開claimは runner_task_command_claim.rs:89,218,319、エラー応答は同:43。map-domain-comparisons.md:31 は候補の状態・時刻条件28件の単独比較で、実受領の別記録 command-claim-scope.tsv を参照する。同一エラー条件の公開比較は未確認。
- command-result-repository-contract.ts の固定版参照調査: 旧 validation-result-acceptance.ts:621,637 は scope、未知操作、認可拒否、identity conflict をそれぞれ受入側のscope、command not found、stale、duplicateに変換し、その他をpersistenceに集約する。task-transport.ts:304 は診断コードにも列挙。Rustの通常結果保存の近傍は runner_task_plain_result.rs:67。workflow-result-replay-http.tsv は公開HTTPの22条件を実測し、一部の後続命令衝突・結果再送で応答差を記録する。ただし個別の旧型付きエラーとRustの同条件試験の対応は未確認。

## Findings

- なし

## Follow-up

- queueの公開応答への変換、子タスク受領のRust経路、各エラーに対応するRust既存試験を追加調査する。公開比較の記録を各エラー条件へ結び付けるまで、同等性を判断しない。
