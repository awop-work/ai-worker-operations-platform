# AWOP-10-30-C1: Runner残存Testの追加縮減

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-30
- 対応要件：既存要件・AC・公開Runner Contract・Securityの機能保証を維持するTest整理
- 対応AC：AWOP-10-29-C1、既存Runner Ticketの受入条件
- 依存：AWOP-10-29-C1
- Execution Repository：`awop-runner`

## 目的

AWOP-10-29-C1で残したRunner Testを再監査し、現行機能の固有保証を担わない追加の重複・harness専用・実装詳細Caseだけを削除する。Credential、Process安全停止、Transport、Concurrency、Map／Evidence、fail-closed／Recoveryの固有保証を残し、Testを追加しない。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.test.json`
- `tsconfig.json`

## 対象

- [x] 全現行Testを要件／AC、Runner境界、Security、Failure／Recoveryへ再分類する
- [x] 入口・前提・入力・観測が同一で完全に代替されるCaseだけを削除する
- [x] Credential境界、Process安全停止、Transport、Concurrency／Map整合、Evidence／Recoveryの唯一の保証を残す
- [x] 削除PathとTest名、代替根拠または要件外根拠をReportへ記録する

## 対象外

- `src/`、公開Runner Contract、外部Credential、OS外部接続の変更
- Credential／Security／否定系／Concurrency／Recovery／Evidenceの固有Testの根拠なし削除
- Test追加、Assertion弱体化、Skip追加、生成物の手動削除

## 受け入れ条件

- [x] 全Testの保持・削除・判断不能分類と根拠がある
- [x] Local RunnerのProduct要件、Security／fail-closed、否定系、Concurrency／Recovery／Evidence保証が残る
- [x] Test discovery、設定、script、Fixture cleanupが壊れていない
- [x] `src/`、公開Contractの差分がなく、新規Testがない
- [x] 対象Test、typecheck、build、lint、`git diff --check`を確認する

## 検証

- [x] Test登録数・Path・要件／AC対応の削除前後比較
- [x] Unit／Integration Test入口、typecheck、build
- [x] Credential境界、否定系、Concurrency、Recovery、Evidence確認
- [x] 削除参照検索と`git diff --check`

## Coordinator実行記録

- Group：AWOP-10-30
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-runner` Runtime worktree

## Coordinator受入Evidence

- Worker-2のcompleted ReportとSummaryを回収し、実差分が`tests/`配下の3ファイル、3 Case削除だけであることを確認した。配布関数名／旧aliasの存在確認は実装詳細であり、legacy artifact名拒否は保持された`manifest fixes the current artifact, runtime, and signing contract` Unitの同一入力群で代替され、低レベルFixtureのcommit／map再現は保持された`run() verifies and cleans a second independent local attempt` Integrationで代替されている。Credential、Process安全停止、Transport、fail-closed、Concurrency、Map／Evidence、Recovery、Fixture cleanupの固有保証は残っている。
- Test登録数は320件から317件へ減少し、49 Test Fileを保持した。`npm test`（281 unit tests）、`npm run test:integration`（30件）、`npm run typecheck`、`npm run build`、削除参照／Scope監査、`git diff --check`は成功した。`npm run lint`は`package.json`にscriptがなく、local eslint binaryもないため実行不能である。`src/`、公開Contract、package／tsconfig、他Repositoryの変更はない。
