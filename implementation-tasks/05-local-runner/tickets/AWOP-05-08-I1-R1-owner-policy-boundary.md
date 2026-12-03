# AWOP-05-08-I1-R1: Runner Owner Policy境界

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08-I1
- 依存：AWOP-05-08-C1、AWOP-05-08-C2、AWOP-05-08-C2-R1
- 発生元：PR #81 Review High 3／Medium

## Write Scope

- `src/local-runner/task-execution.ts`
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-I1-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

OS隔離方式、process start所有権、Transport／Session、Main起動、Lease、既存C0〜C3 Source、Schema／Migration、Package、Ticket statusは変更しない。既存契約の後方互換は残さず、呼出し側とTestを同じ変更で更新する。

## 目的

環境変数とegressの許可主体をuntrusted Task入力からRunner Ownerのtrusted host compositionへ移し、Project／Task入力から許可範囲を拡張できないようにする。

## 対象

- [x] `sourceEnvironment`、`allowedEnvironmentKeys`、`egressPolicy`をuntrusted `TaskExecutionInput`から除く
- [x] trusted host側のResolver／PortがTask種別とRepository identityに基づいてEnvironmentとegress policyを供給する
- [x] AI Provider credentialとRepository Command環境を分離し、Repository CommandへProvider keyを渡さない
- [x] Repository egressはOwner保存設定を正本とし、未設定・不正・用途不一致をdefault denyにする
- [x] credential否定Testを正しい`REPOSITORY_COMMAND`／`AI_CLI`入力でEnvironment gateへ到達させる

## 受け入れ条件

- [x] Task／Project入力がEnvironment keyまたはegress許可を追加・上書きできない
- [x] `OPENAI_API_KEY`、`ANTHROPIC_API_KEY`を含むProvider credentialがRepository Commandへ渡らない
- [x] AI Provider channelとRepository channelがOwner policy解決後も混同されない
- [x] malformed／unavailable Owner policyでは子processを開始せず`DISABLED`になる

## 検証

- [x] Owner policy境界Unit Test
- [x] Runner境界Integration TestのEnvironment／egress否定系
- [x] `npm run typecheck:runner`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

2026-09-05にattempt 1のReport、Summary、実差分、Acceptance Criteriaを突合した。`TaskExecutionInput`からEnvironment／egress許可fieldを削除し、trusted hostが注入するResolverへTask kind、Task ID、Repository identityだけを渡す。Resolver未設定・malformed・channel不一致は子process開始前に`DISABLED`となり、Repository Commandに`OPENAI_API_KEY`または`ANTHROPIC_API_KEY`が残る場合はCredential gateで拒否する。レビューMediumの否定ケースも正しい`REPOSITORY_COMMAND`入力でEnvironment gateへ到達する。

Coordinator独立確認はUnit 4件、macOS Integration 3件、`npm run typecheck:runner`、spikes対象Typecheck、対象ESLint、`git diff --check`がすべて成功した。R2のOS-owned process startとR3のauthenticated ingressは先取りしていない。
