# cp-parity-claim-local 実行Summary

- Task: cp-parity-claim-local
- Worker: slot-2
- Attempt: dc268b09-9df7-4525-926d-900845fdb424
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:47:45.605Z

## 実行結果

指定範囲の静的照合は未完了です。旧版が永続化でき、Rust が拒否すると確定できる条件は特定できませんでした。Runner Claim のロール条件に差があり、追加確認が必要です。

## 変更Path

- なし

## 検証

- git show 26d945574c212d03804845a25b5774eaf7e9a23f と rg による指定範囲の静的照合: 一部実施。テスト、DB 操作、外部接続、ファイル変更は行っていません。

## Findings

- 報告（未検証）: 未確定: 旧版の Runner Claim は src/control-server/task-assignment/cli-task-receipt-production.ts:937-955, :992-994 で VIEWER を既知のロールとして受け入れ、TASK_RECEIVE が enabled の場合に先へ進みます。旧版の eligibility-facts.ts:14-22 も現在の Membership と対応する Permission を照合します。一方、現行 crates/awop-control-plane/src/runner_task_receipt.rs:199-201 と claim_reservation.rs:166-169 は PROJECT_ADMIN と MEMBER に限定します。ただし、VIEWER に TASK_RECEIVE を有効化でき、かつ Claim 対象 Task を割り当てられる状態が旧版の実際の入口から成立するかは未確認のため、確定した互換性不具合とは扱えません。
- 報告（未検証）: 提案: 上記の状態が要件と旧版の入口で成立すると確認できた場合は、Rust のロール固定条件を見直し、現在の Membership と有効な TASK_RECEIVE Permission を維持した局所修正を検討します。専用テスト DB で同一の VIEWER、Permission、Task、Runner の条件を旧版と Rust に与え、Claim・関連レコードの永続化を比較する試験が必要です。
- 報告（未検証）: 未確認: Browser 担当変更と Runner messages については、旧版の入口から実際の永続化までの条件を十分に照合できていません。

## Follow-up

- 指定された静的調査を続け、VIEWER の権限設定・担当割当の成立条件と、Browser 担当変更および Runner messages の旧版から DB mutation までを照合する。
