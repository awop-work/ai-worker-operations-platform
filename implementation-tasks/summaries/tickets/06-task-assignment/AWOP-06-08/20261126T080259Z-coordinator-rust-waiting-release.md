# AWOP-06-08 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:02:59Z

## 実行結果

Rust の Resume が、依存、承認 Gate、競合、確認回答、Contract の再承認を既存の待機条件で照合する。承認済みの現行 Contract、Runner Session、実行権がそろう場合にだけ、次の開始指示を保存する。

## 変更Path

- `crates/awop-control-plane/src/receipt_waiting_admission.rs`
- `crates/awop-control-plane/src/runner_task_resume.rs`

## 検証

- 隔離 PostgreSQL の Runner v1 HTTP 試験で、依存未解決、キュー待ち、統合確認待ち、承認記録なし、未承認 Gate の再開拒否を確認。承認後の再送では新しい実行、Lease、開始指示が各1件。
- オフラインで workspace の書式と Clippy を確認。既定のテスト127件が成功。

## Findings

- `src/control-server/task-assignment/queue/waiting-resume.ts` と待機判定の条件を照合。実 Runner を使う再接続と統合確認は別の検証範囲。

## Follow-up

- Scope 内に残る承認・競合・待機の経路を個別に確認する。
