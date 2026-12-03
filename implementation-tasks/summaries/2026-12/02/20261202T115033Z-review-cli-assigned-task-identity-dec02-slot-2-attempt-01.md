# review-cli-assigned-task-identity-dec02 実行Summary

- Task: review-cli-assigned-task-identity-dec02
- Worker: slot-2
- Attempt: 8ce91a18-700c-45cb-8f1a-ec82685e5392
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T11:50:33.153Z

## 実行結果

固定版の Control Plane における通常の一覧・受領経路は比較できた。旧 Runner 内部テストと配布 Runner の入力生成元、および既存の正規入力の一覧・受領記録そのものは指定読取範囲外のため、結び付けを保留する。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455, 81a55d6; remaining-assertion-batches.tsv の対象行を確認: 固定版の静的調査のみ。テスト実行、環境作成、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観察・旧主体】26d9455 の src/control-server/task-assignment/cli-task-principal.ts:5-24 は runnerId、ownerUserId、sessionId を bounded ASCII identifier、restoreGeneration を 0 以上の安全な整数として検査する。これは形状検査であり、認証ブランド自体の検査ではない。
- 報告（未検証）: 【観察・旧利用箇所】cli-task-read.ts:36-43,103-115 は四項目を request と照合し、cli-task-read-production.ts:325-353,420-428,500-540,739-751 は Runner・Session・Binding・membership・担当者検索と受領可能性の投影に使う。cli-task-receipt.ts:129-152 と cli-task-receipt-production.ts:574-634,893-912 は形状と request の一致を検査し、受領時の Session・現在世代・権限を確認する。
- 報告（未検証）: 【観察・旧 HTTP】src/app/api/runner/v1/tasks/read/route-implementation.ts:51-85 は呼出元の Bearer credential と request の runnerId、sessionId、restoreGeneration を認証へ渡す。claim/route-implementation.ts:52-82 は request に世代を要求せず runnerId と sessionId を渡す。runner-transport/runner-authentication.ts:547-634 は credential と Runner 所有者を DB から検証し、Session が接続中かつ現在世代に一致することを確認して主体を生成する。claim では現在世代を DB から補う。connect 時の sessionId と世代は呼出元の request から受け取り、検証後に保存される（同ファイル:670-712）。
- 報告（未検証）: 【観察・テストとの差】tests/integration/awop-09-22-c2-d1/task-read.test.ts:415-436,482-497 は fixture から四項目の平文オブジェクトを直接作り read port に渡すため、Bearer 認証や HTTP 入口での主体生成を通らない。この Control Plane 側の内部入力と実 HTTP の差は確認できるが、旧 Runner 側の内部テスト入力は指定範囲にないため、その具体的な生成方法は未確認。
- 報告（未検証）: 【観察・Rust 一覧】81a55d6 の crates/awop-control-plane/src/runner_task_read.rs:91-128 は呼出元の request から runnerId、sessionId、restoreGeneration、userId、projectId、runnerBindingId、operationId を受け取る。connected_runner は現在世代の接続済み Session と Runner を DB で照合し、owner を取得する（runner_session.rs:274-290）。有効な Bearer credential を検証し、request userId と DB owner の一致後、DB owner の担当タスクを検索する（runner_task_read.rs:105-128,194-212,220-240）。
- 報告（未検証）: 【観察・Rust 受領と ID】runner_task_receipt.rs:74-94,290-337 は request から userId、projectId、taskId、runnerId、runnerBindingId、sessionId、operationId を受け取り、現在の復元世代を DB から取得して Session と credential を確認する。userId は DB の Runner owner と照合する。operationId の SHA-256 と用途別 prefix から command、claim、lease、reservation、execution ID を生成し、resultId は別にランダム生成する（同:126-143,381-394,431-453）。旧版も operationId の SHA-256 と同じ用途別 prefix を使い、resultId は既定で randomUUID を使う（cli-task-receipt-production.ts:315-316,346-348,1225,1286-1288、cli-task-receipt.ts:129-135）。両版とも受領 request 自体から復元世代を採らない。
- 報告（未検証）: 【観察・記録の範囲】指定された spec の docs/migrations/rust/2026-11-30-parity/remaining-assertion-batches.tsv:204-206 は旧一覧 DB ケース task-read.test.ts:482 と、旧一覧 production のケース・既存比較 runner-state-lock-and-list.md／receipt-dependency-versions.tsv を指す。これは記録への参照と旧試験結果の記載であり、今回その参照先の正規入力や Rust 実行記録の内容までは確認していない。
- 報告（未検証）: 【保留】CLI 側が operationId、sessionId、各 request 値を実際にどのように生成・受渡しするか、旧 Runner 内部テストとの詳細な差、既存の正規入力による一覧・受領記録との対応は、この読取範囲だけでは断定できない。観察した ID 生成と世代処理だけから、製品経路全体の同等性や不具合を断定しない。

## Follow-up

- 照合を完了するには、旧版と配布 Rust 版の Runner の該当 CLI・transport 実装と内部テスト、および一覧・受領の既存比較記録を対象を特定して読取範囲に追加する必要がある。
