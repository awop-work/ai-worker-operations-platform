# AWOP-09-22-C1 Rust 再接続後の明示再開

- Worker: coordinator
- Attempt: 隔離 PostgreSQL・HTTP 検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T07:35:09Z

## 実行結果

既存の CLI 要求で、同じ Runner の新しい Session による再開を受け付ける。旧 Session、解放済み Lease、現行の契約と競合判定を確認して、同じ Claim と予約を保持する。復元後は失効した Execution を維持し、Claim を現行世代へ引き継ぐ。新規 Execution と Lease、Task 遷移、開始指示を同じ取引で保存する。

Runner が接続直後の PAUSED でも、既存の受領同意と設定、現在の接続、取消整理条件を確認して、この明示操作だけを処理する。利用者が手動停止した Runner は拒否する。

## 変更Path

- `crates/awop-control-plane/src/runner_task_resume.rs`
- `crates/awop-control-plane/src/runner_task_receipt.rs`
- `crates/awop-control-plane/src/runner_task_read.rs`
- `crates/awop-control-plane/src/browser_task_receipt.rs`
- `README.md`

## 検証

- 同一世代と復元後の2ケースを隔離 PostgreSQL で実行した。どちらも同じ操作の同時送信は ACCEPTED と DUPLICATE を返し、開始指示と新 Lease は各1件だった。
- 旧 Session、未解放 Lease、古い競合判定、手動停止を拒否した。復元処理後も旧 Execution は INVALIDATED、旧 Lease は RELEASED のままで、Claim と新 Execution は現行世代を参照した。

## Follow-up

競合判定は専用 Fixture で現行世代の判定を用意した。Runner が実際の通信断から停止結果・作業ツリーを引き継ぐ区間と、すべての WAITING 理由は別途確認する。
