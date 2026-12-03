# parity-gate-conflict-reevaluation 実行Summary

- Task: parity-gate-conflict-reevaluation
- Worker: slot-3
- Attempt: 08941130-0142-411d-a876-32f95abc2a9e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:27:20.168Z

## 実行結果

現物の Human Gate 決定経路では、旧 TypeScript 版と Rust 版のいずれも、Gate の承認トランザクション内で仕様競合の自動再評価や Task の disabled 解除を書き込んでいない。両者は Gate・Decision・Audit の保存について同じ種類の副作用を持つ。ただし、通常起動後の実行結果と旧 fixture 専用処理の全体は確認できていないため、移植の全数調査としては未完了。

## 変更Path

- なし

## 検証

- 指定 read scope と requirements の読み取り・参照検索: 静的に確認。製品・試験の実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 要件は、確定済み仕様の Evidence を使って Supervisor が再判定すると記載している（ai-worker-operations-platform/requirements/07-conflict-and-gates.md:156）。この記載だけから Gate 承認トランザクション内での即時実行までは断定できない。
- 報告（未検証）: 旧 HTTP POST は src/app/api/projects/[projectId]/human-gates/[humanGateId]/route.ts:3 から route-implementation.ts:251 の decision repository に到達する。src/auth/server-bootstrap.ts:1277 の通常の production composition は createHumanGateDecisionRepository を接続する。同 repository の Serializable transaction は Gate 更新、Decision 作成、Audit 追加を行うが、再評価呼び出しや Task 更新は含まない（src/control-server/persistence/human-gate-decision-repository.ts:1095、:1290、:1330、:1370）。
- 報告（未検証）: Rust の通常 HTTP 構成は crates/awop-control-plane/src/http.rs:172 で Gate routes を接続し、browser_gates.rs:533 から human_gate_write.rs:63 の Serializable transaction と human_gate_decision.rs:96 に到達する。後者も Gate 更新、Decision 作成、Audit 追加を行い、再評価や Task 更新は行わない（human_gate_decision.rs:255、:260、:285）。この範囲では旧版と同じ不在であり、旧版に存在した追加 transaction 副作用が Rust で欠落したとは確認できない。
- 報告（未検証）: Rust は承認後の受領判定で未承認の仕様競合 Gate の存在を照会するため、APPROVED になるとその Gate 条件は除外される（crates/awop-control-plane/src/claim_reservation.rs:248）。これは Task の状態更新や再評価を意味しない。別途未解決 Blocker があれば待機解除を妨げる（receipt_waiting_admission.rs:34）。
- 報告（未検証）: 旧 C5 integration fixture は Gate 作成・再利用と DISABLE_NEW_TASK の recommendation を検証するが、解決後の自動再評価や Task 解除を検証していない（tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:352）。Rust HTTP 試験には合成 Gate の判断操作があるが、これも実運用の再評価を示す証拠とは区別する必要がある（crates/awop-control-plane/tests/browser_auth_http.rs:3254）。

## Follow-up

- 旧 fixture 専用の再評価・解除処理を指す対象ファイルまたは版を特定し、通常起動の呼出元との接続を追加確認する。
- 通常起動から Gate 解決後の再評価、Task／Blocker 状態、受領可否までを実 DB で確認する。今回は実行していない。
