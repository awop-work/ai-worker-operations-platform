# AWOP-10-19-C2: Runner／Agent／Map Unit Test Caseの重複・不要性整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-19
- 対応要件：なし（開発用Test衛生）
- 依存：AWOP-10-18

## 目的

Runner、Agent、Map領域のUnit Testを要件・Contract・実行対象へ照合し、重複または明確に不要な個別Caseだけを削除する。Process、Credential、Transport、Concurrency、Map整合性、安全停止の保証は維持する。

## Write Scope

- `tests/unit/agent-coordination-status.test.ts`
- `tests/unit/agent-launcher.test.ts`
- `tests/unit/agent-macos-d3-host-runner/`
- `tests/unit/agent-report-handoff.test.ts`
- `tests/unit/awop-05-01-egress-control.test.ts`
- `tests/unit/awop-05-01-file-isolation.test.ts`
- `tests/unit/awop-05-01-process-control.test.ts`
- `tests/unit/awop-05-01-resource-and-environment-limits.test.ts`
- `tests/unit/awop-05-02-cli.test.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `tests/unit/awop-05-03-credential-contract.test.ts`
- `tests/unit/awop-05-03-credential-lifecycle/`
- `tests/unit/awop-05-03-credential-redaction.test.ts`
- `tests/unit/awop-05-03-keychain-store.test.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/unit/awop-05-04-runner-availability.test.ts`
- `tests/unit/awop-05-05-execution-slots-queue.test.ts`
- `tests/unit/awop-05-05-heartbeat-lease.test.ts`
- `tests/unit/awop-05-05-transport-session/`
- `tests/unit/awop-05-06-crash-recovery-faults.test.ts`
- `tests/unit/awop-05-06-idempotent-receive-replay.test.ts`
- `tests/unit/awop-05-06-intent-result-lifecycle.test.ts`
- `tests/unit/awop-05-06-operation-journal.test.ts`
- `tests/unit/awop-05-06-pr76-review.test.ts`
- `tests/unit/awop-05-08-egress-policy.test.ts`
- `tests/unit/awop-05-08-process-group.test.ts`
- `tests/unit/awop-05-08-process-isolation.test.ts`
- `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- `tests/unit/awop-07-01-conflict-input.test.ts`
- `tests/unit/awop-07-02-determinism-unknown.test.ts`
- `tests/unit/awop-07-02-physical-overlap-review.test.ts`
- `tests/unit/awop-07-02-physical-overlap.test.ts`
- `tests/unit/awop-07-02-semantic-impact-review.test.ts`
- `tests/unit/awop-07-02-semantic-impact.test.ts`
- `tests/unit/awop-08-01-map-constraints.test.ts`
- `tests/unit/awop-08-01-map-schema-contract.test.ts`
- `tests/unit/awop-08-02-generic-analyzer.test.ts`
- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`
- `tests/unit/awop-08-03-change-set-draft.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-19-C2/`

## 対象

- [ ] 各Caseの入口、前提、入力、観測結果を分類する
- [ ] 同一保証を重複しているCase、現行Contract上の到達不能Case、明確な廃止Caseだけを削除する
- [ ] Process／Credential／Transport／Map／Concurrency／安全停止の否定系は残す
- [ ] 削除前後のCase登録と局所ValidationをSummaryへ記録する

## 対象外

- `tests/unit/rewrite-import-aliases.test.ts`、全Integration Test、Core Unit Test、Product Source、設定、Ticket本文
- Testファイル名変更、Assertion弱体化、Skip条件変更、判断できないCaseの削除

## 受け入れ条件

- [ ] 削除Caseごとに、削除理由と代替する保持Caseまたは現行Contract上の根拠がある
- [ ] Runner／Agent／Map要件対応と安全境界のCoverageが削除前後で欠落していない
- [ ] C2のWrite Scope外に変更がない
- [ ] 変更Testの局所実行、対象Typecheck、Lint、`git diff --check`が成功する
- [ ] Summaryに保持・削除・未確認Caseの分類を記録する

## 検証

- [ ] 変更対象Unit Testのcompiledまたは既存直接実行
- [ ] 対象Typecheck
- [ ] 変更PathのLint
- [ ] 削除Case名・Pathの直接参照検索
- [ ] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-19
- Integration target：`main`
- Group Branch：`coordination/awop-10-19-test-prune`
- 所有者：Coordinator
- Base commit：`432b12add3f9651457617ec40a3b7e031f257fd4`
- Worktree：Group Branchの現行Repository worktree
