# review-g2-scope-gate-persisted-contract 実行Summary

- Task: review-g2-scope-gate-persisted-contract
- Worker: slot-1
- Attempt: 9919f195-5882-43c9-b5e5-efd6b51c713f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T04:29:11.719Z

## 実行結果

保存済み Scope Gate の生成内容と現行 Rust の Browser 投影・判断フェンスを照合した。旧 TS の Browser ルートと表示実装は指定された読取範囲に存在せず、その挙動の比較は未完了。

## 変更Path

- なし

## 検証

- 指定範囲のソースおよび対象 Ticket の読取: 静的照合を実施。ファイル変更、外部接続、DB 操作、テスト実行は行っていない。

## Findings

- 報告（未検証）: 観測: 旧 TS の Scope 停止 producer は judgmentTarget に保存済み record を入れ、表示用 choices を「Approve requested scope」「Reject requested scope」として gate を reason.gate に保存する。approvalTarget は WAITING 遷移後の Task／Execution と Contract・Map・Conflict・Queue の version を固定する。根拠: src/control-server/workflow/task-workflow-production-continuation.ts:275、:288、:297。
- 報告（未検証）: 観測: 現行 Rust producer も同形の reason.gate を保存するが、Browser GET /api/projects/{projectId}/human-gates は reason のトップレベルから choices と judgmentTarget を読む。トップレベルに choices がないこの保存形状では projection が失敗し、可視行に含まれれば一覧全体が HUMAN_GATE_UNAVAILABLE となる。仮にネストされた表示用 choices をそのまま渡しても、Browser は APPROVE／REJECT／RETURN／ESCALATE のみを残すため空になり失敗する。根拠: crates/awop-control-plane/src/runner_workflow_scope_gate.rs:141、:151、crates/awop-control-plane/src/browser_gates.rs:216、:419、:442、:513。
- 報告（未検証）: 観測: Browser 判断ルートは POST /api/projects/{projectId}/human-gates/{humanGateId}。APPROVE／REJECT は choice、expectedVersion、空でない comment を要求する。判断時には有効な Project membership、OPEN、version 一致、現在の approver 本人を確認する。閲覧は現在の approver または Task assignee 等に限定され、閲覧可能であることは判断権限を意味しない。根拠: crates/awop-control-plane/src/browser_gates.rs:29、:465、crates/awop-control-plane/src/human_gate_decision.rs:21、:103。
- 報告（未検証）: 提案: 永続 record から判断に必要な proposalId、classification、nextAction、approver role、current／requested／dependent／continuable／stopped scope、requestedScopeWriteAllowed、reapprovalFields、および approvalTarget の Contract・Map・Conflict・Task・Execution・Queue 識別子と version を選択的に投影する。判断 choices は既存 Browser 契約の APPROVE／REJECT に対応付ける。proposalInput.contract や record 全体の無加工コピーは避ける。現在の汎用 JSON フェンスは path、command、session などのキーとローカルパスを拒否するため、record 全体は通らない。根拠: crates/awop-control-plane/src/runner_workflow_scope_gate.rs:73、:141、crates/awop-control-plane/src/browser_gates.rs:97、:130、:182、:355。
- 報告（未検証）: 維持すべき制約: Contract 内かつ forbiddenScope に抵触しない追加は Task assignee、Contract 外または禁止範囲に関わる追加は requester の再承認とする。requested scope は現在の scope と重複させず、承認前の書込みを許可しない。Rust producer は現在全既存 scope を dependent、continuable を空として停止する。根拠: crates/awop-control-plane/src/runner_workflow_task_proposal.rs:28、crates/awop-control-plane/src/runner_workflow_scope_gate.rs:33、:50、:73、src/control-server/workflow/scope-expansion-proposal.ts:217、:359。
- 報告（未検証）: 維持すべき再開条件: 旧 TS の再開判定は proposal と承認者 ID／role の一致、Contract・Map・Conflict の現在性、追加範囲の Reservation、元 Runner の binding、新しい Execution ID を確認する。Project または他 Task への影響は Project Admin にエスカレーションし Gate を保持する。Browser での表示・判断だけを再開許可や Scope 拡張の完了と解釈しない。根拠: src/control-server/workflow/scope-expansion-resume.ts:785、:804、:815、:829。
- 報告（未検証）: 未解決: 指定された src/control-server/human-gates は存在せず、旧 TS Browser の表示・判断選択・対象ルートの実装を読取範囲内で特定できなかった。そのため旧 TS の実際の HTTP ルートと現行 Rust との差は断定できない。

## Follow-up

- 旧 TS の Human Gate Browser ルートと表示・判断実装の実際のパスを読取範囲に追加し、ルートと画面上の選択肢の比較を完了する。
