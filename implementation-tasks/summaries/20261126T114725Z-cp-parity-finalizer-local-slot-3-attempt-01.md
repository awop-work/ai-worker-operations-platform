# cp-parity-finalizer-local 実行Summary

- Task: cp-parity-finalizer-local
- Worker: slot-3
- Attempt: 2f683dc9-e99e-4832-8a84-36efb7dcf192
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:47:25.305Z

## 実行結果

指定範囲の静的調査を完了し、COMMIT・PUSH・DRAFT_PR に共通する旧版との差を2件特定した。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d945574c212d03804845a25b5774eaf7e9a23f: 対象の旧版コミットをローカルで確認した。
- 静的調査: 旧版は git show、Rust は現在の作業ツリーを読み取って照合した。テストと DB 検証は実行していない。

## Findings

- 報告（未検証）: 【確定・再送時の継続処理】旧版の結果配送入口は src/control-server/persistence/runner-finalizer-command-queue.ts（26d945574c212d03804845a25b5774eaf7e9a23f:706-718、741-759）。初回保存後と同一結果の再送時に continuation を呼び、WAITING や失敗時は未処理のまま再試行できる（同:766-805）。Rust の crates/awop-control-plane/src/runner_finalizer_queue.rs:358-369、386-427 は結果を保存し、同一再送に DUPLICATE を返すが、その入口から継続処理を起動しない。再起動・通常時の回復ループは crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:470-526 に存在するため、永続的に停止するとまでは断定できないが、再送を契機とした即時再試行は欠ける。変更候補は保存または同一再送のコミット後に既存の回復処理を安全に起動し、失敗しても保存済み結果の応答を維持すること。局所試験は tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2867-2922 を根拠に、初回 WAITING 後の同一再送、重複実行防止、再送なしの回復を3操作について確認する。
- 報告（未検証）: 【確定・旧形式 continuation digest の再開】旧版は保存済み JSONB の全内容が要求された continuation と一致する場合、過去の順序依存 digest を正規 digest に修復して再利用する（src/control-server/persistence/runner-finalizer-command-queue.ts、旧版:272-302、435-457）。Rust は crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:193-208、325-338 および crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:103-110 で正規 digest との一致を必須とするため、その旧形式行は継続を拒否される。変更候補は、旧版と同様に期待する continuation の完全一致と既存 digest の形式を確認したうえで条件付き修復を行うこと。局所試験では旧形式 digest の保存行を用いて、完全一致時の再開と不一致時の拒否を、再送・再起動回復の両経路で検証する。実データに該当行が存在するかは未確認。

## Follow-up

- なし
