# review-g2-cancel-repository-contract-parity 実行Summary

- Task: review-g2-cancel-repository-contract-parity
- Worker: slot-1
- Attempt: 38742b64-cd7b-4e55-b7b4-95a9e9434440
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:06:01.983Z

## 実行結果

指定範囲では、Rust に旧 TaskStateRepository.cancel と同等の永続化入口は見つからなかった。最小の忠実な移植先は、既存の判定・Safety 処理を利用する内部トランザクション境界であり、公開 API は不要。現在の Rust テストは受付後の一部を検証するが、旧 Repository の Cancel トランザクションを置き換える証拠にはならない。

## 変更Path

- なし

## 検証

- git diff --stat 26d9455 HEAD -- src/control-server/task-assignment tests/integration/awop-07-11-c0-cancel-state-machine.test.ts tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts: 差分なし。固定 checkout の HEAD は 3b8ce9681b0e376e10e9998071073d170d0bdc92。
- 指定範囲の静的検索とソース照合: 実施。契約に従いテスト実行・外部接続・ファイル変更なし。

## Findings

- 報告（未検証）: 確認事実: 旧 [task-state-repository.ts]([local path omitted] の cancel は Serializable transaction で cancelTaskInTransaction を呼び、競合時に上限付き再試行する。[C0 Ticket]([local path omitted] は新規公開 Endpoint を範囲外とする。前回レビューの公開受付 caller 未確認という結論は、内部 Repository 契約が存在しないことを意味しない。
- 報告（未検証）: 確認事実: Rust の [cancel.rs]([local path omitted] は認可済み真偽値を受け取る純粋な判定で、DB 更新も認可の再確認も行わない。指定 Rust 範囲の検索ではその実運用呼び出しと CANCELING への受付 writer は見つからなかった。[cancel_safety_outbox.rs]([local path omitted] は既存の Cancel を処理する後続 worker であり、受付 writer の代替ではない。既存の判定関数、Safety の DB admission・project 単位処理、outbox consumer は再利用可能な部品だが、それらだけで受付済みの永続化操作を提供してはいない。
- 報告（未検証）: 提案: 内部の project-scoped Cancel 操作を一つ設け、同一 Serializable transaction 内で最新の Task・Requester・Assignee・active Membership・Claim・Execution を読み直し、version と整合性を検証する。READY は Requester または Project Admin、Claim 成立後は現在の Assignee または Project Admin を許可する。呼出元の actorRole や authorized を信頼しない。旧実装と同様に Task を CANCELING にし、実行中 Execution と通常 command を無効化し、Claim・Lease または READY の queue entry を解放し、履歴と同一 transaction の Cancel Audit を記録する。該当する command binding がある場合は既存 Safety marker を保持しつつ決定的な Cancel marker を作る。監査失敗時は全体を rollback する。根拠: [cancel-state-machine.ts]([local path omitted]
- 報告（未検証）: 提案: 受付では既存 Safety admission と容量・project scope の境界を維持し、受付済み安全操作を破棄しない。競合時は旧実装のように serialization failure のみを上限付きで再試行する。二重 Cancel は同じ成功結果を返す API 冪等性ではなく、状態・version の競合として拒否し、状態遷移と監査を一度だけ適用する。後続の Safety 配送や remote result の重複処理とは別の境界である。
- 報告（未検証）: テスト対応: [C0 integration]([local path omitted] の監査ロック serialization failure の成功再試行・上限・非 serialization failure は、Rust の受付 transaction と監査を通る同等テストがないため退役不可。
- 報告（未検証）: テスト対応: 同 C0 の [claimed Task の遷移]([local path omitted] は Task version、Execution・Claim・Lease・command、Safety marker、履歴・監査、stale operation 拒否、再 Cancel 拒否を組み合わせて検証する。Rust の [runner_safety_cancel_test.rs]([local path omitted] は CANCELING や marker を直接投入して STOP 配送を検証する後続 coverage であり、受付 transaction の代替にならない。旧テストの契約は退役不可。
- 報告（未検証）: テスト対応: 同 C0 の [durable Safety 保持]([local path omitted] は既存 Safety work を Cancel 開始時に無効化しないことを検証する。Rust の outbox 回復・配送テストは隣接 coverage だが、開始時の保持を証明しないため退役不可。
- 報告（未検証）: テスト対応: 同 C0 の [Membership・Assignee 再確認]([local path omitted] と [DONE 拒否・無変更]([local path omitted] は、Rust の純粋な DONE 判定だけでは永続 DB の認可・無変更を証明できず、いずれも退役不可。
- 報告（未検証）: テスト対応: [C2 integration]([local path omitted] の同一 project/version 同時 Cancel は一方のみ成功し、監査も一件となることを検証する。同ファイルの [Audit Append 失敗]([local path omitted] は append failure と不正監査入力で全 mutation を rollback することを検証する。Rust の remote terminal の重複処理・監査は別段階なので、どちらも退役不可。
- 報告（未検証）: 未解決: READY、WAITING、REVIEW の実 DB 受付、queue 除去、権限と stale 操作の各境界は C0 の要求上も必要だが、指定された C0 integration ファイルだけでは全状態の transaction coverage は確認できない。Rust の専用 DB Safety テストには ignore 指定があり、今回その実行結果は得ていない。公開 ingress の全経路、既存データ移行時の実動作、候補の全体回帰も指定範囲外または未実行である。

## Follow-up

- 旧テストを削除する前に、内部 Cancel 入口を対象とする専用 PostgreSQL テストで上記の transaction・認可・競合・rollback を対応付け、skip なしの結果を確認する。
