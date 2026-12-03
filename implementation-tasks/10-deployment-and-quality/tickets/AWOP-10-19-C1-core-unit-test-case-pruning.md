# AWOP-10-19-C1: Core Unit Test Caseの重複・不要性整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-19
- 対応要件：なし（開発用Test衛生）
- 依存：AWOP-10-18

## 目的

CoreのUnit Testを要件・Contract・実行対象へ照合し、重複または明確に不要な個別Caseだけを削除する。認証、認可、Project境界、Persistence、共有Contract、否定系の保証は維持する。

## Write Scope

- `tests/unit/application-session-runtime.test.ts`
- `tests/unit/application-session.test.ts`
- `tests/unit/audit-context.test.ts`
- `tests/unit/audit-event-contract.test.ts`
- `tests/unit/audit-event-ingress.test.ts`
- `tests/unit/audit-event-query.test.ts`
- `tests/unit/audit-event-store.test.ts`
- `tests/unit/auth-browser-boundary.test.ts`
- `tests/unit/auth-input-validation.test.ts`
- `tests/unit/auth-server-bootstrap.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/confirmation-code-lifecycle.test.ts`
- `tests/unit/confirmation-code-repository.test.ts`
- `tests/unit/confirmation-code-verification-port.test.ts`
- `tests/unit/correlation-context.test.ts`
- `tests/unit/generation-fence.test.ts`
- `tests/unit/github-identity.test.ts`
- `tests/unit/github-oauth.test.ts`
- `tests/unit/internal-api-contract.test.ts`
- `tests/unit/invite-acceptance.test.ts`
- `tests/unit/invite-lifecycle.test.ts`
- `tests/unit/invite-repository.test.ts`
- `tests/unit/local-repository-identity.test.ts`
- `tests/unit/membership-repository.test.ts`
- `tests/unit/operation-identity.test.ts`
- `tests/unit/project-authorization.test.ts`
- `tests/unit/project-context.test.ts`
- `tests/unit/project-list-read-model.test.ts`
- `tests/unit/project-repository.test.ts`
- `tests/unit/project-scope-browser.test.ts`
- `tests/unit/project-scope-runner.test.ts`
- `tests/unit/project-scope.test.ts`
- `tests/unit/repository-runner-binding.test.ts`
- `tests/unit/request-repository.test.ts`
- `tests/unit/role-permission-mutation.test.ts`
- `tests/unit/runtime-configuration.test.ts`
- `tests/unit/shared-contracts.test.ts`
- `tests/unit/state-machine-test-harness.test.ts`
- `tests/unit/structured-logging.test.ts`
- `tests/unit/task-contract-schema.test.ts`
- `tests/unit/version-guard.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-19-C1/`

## 対象

- [ ] 各Caseの入口、前提、入力、観測結果を分類する
- [ ] 同一保証を重複しているCase、現行Contract上の到達不能Case、明確な廃止Caseだけを削除する
- [ ] 認証・認可、Project越境、Persistence、Version／Generation、共有Contractの否定系は残す
- [ ] 削除前後のCase登録と局所ValidationをSummaryへ記録する

## 対象外

- `tests/unit/rewrite-import-aliases.test.ts`（既存Build／import alias契約の対象）
- Runner／Agent／MapのUnit Test、全Integration Test、Product Source、設定、Ticket本文
- Testファイル名変更、Assertion弱体化、Skip条件変更、判断できないCaseの削除

## 受け入れ条件

- [ ] 削除Caseごとに、削除理由と代替する保持Caseまたは現行Contract上の根拠がある
- [ ] Core要件対応と否定系のCoverageが削除前後で欠落していない
- [ ] C1のWrite Scope外に変更がない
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
