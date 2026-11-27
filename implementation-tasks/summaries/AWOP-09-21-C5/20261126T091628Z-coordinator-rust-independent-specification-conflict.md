# AWOP-09-21-C5 Rust Control Plane の独立した仕様競合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:16:28Z

## 実行結果

承認済み旧仕様と新しい依頼が両立しない場合、現在の Map と最新版 Task Plan の Task Impact を照合し、対象が一意なら旧仕様の依頼者へ Human Gate を作成する。対象の特定ができない場合は判定を適用しない。元の依頼者が有効なメンバーでない場合は Project Admin 向けに保存する。

## 変更Path

- `crates/awop-control-plane/src/{claim_reservation,human_gate_decision,receipt_waiting_admission,request_specification_conflict_gate,request_specification_intent_question,runner_task_receipt}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL と Runner 認証付き HTTP で、既存仕様の依頼者への Gate 作成と同じ報告の再送を確認した。Gate は1件だけ作成された。
- 同じ合成 Task で Gate 作成前は Claim を保存でき、作成後は Claim が拒否された。比較のため Claim を保存したトランザクションは取り消した。
- `cargo fmt --all -- --check` と `cargo clippy --workspace --locked --offline --all-targets -- -D warnings` が成功した。

## Findings

- `src/control-server/conflict/specification-conflict-decision.ts` と `src/control-server/gate/specification-conflict-gate-repository.ts` を照合した。移植後も実行済み Task の停止は既存の停止処理が担当する。Gate 作成時に実行中の Task を直接書き換えない。

## Follow-up

- Project Admin への引継ぎと Gate 判断後の再判定を、実データ経路の統合受入で確認する。対象 Task が未確定の判定は、判断を送る先として有効な Task の特定が必要。
