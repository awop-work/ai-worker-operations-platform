# AWOP-10-28-C0: Agent／Skill評価Testと専用実行配線の削除

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-28
- 対応要件：なし（開発用Test衛生）
- 対応AC：なし（Repository衛生・CI整理）
- 依存：AWOP-13-12、AWOP-10-13、AWOP-10-15-P1、AWOP-10-19

## 目的

中央仕様Repositoryに残るAgent／Coordinator運用Testと、隔離FixtureでSkillの出力を評価するTest一式を、製品システム検証から削除する。Agent実装、Skill本文、Repositoryの起動・link checkは維持し、削除によって壊れるTest専用の設定・scriptだけを整理する。

## Write Scope

- `tests/agents/agent-coordination-status.test.ts`
- `tests/agents/agent-launcher.test.ts`
- `tests/agents/agent-report-handoff.test.ts`
- `tests/agents/instruction-links.test.ts`
- `tests/agents/repository-routing.test.ts`
- `tests/agents/skill-eval-typescript.test.ts`
- `tests/agents/worker-instruction-context.test.ts`
- `tests/skill-evals/manifest.ts`
- `tests/skill-evals/prepare.ts`
- `tests/skill-evals/recorded-outputs.json`
- `tests/skill-evals/replay.ts`
- `tests/skill-evals/verify-behavior.ts`
- `tests/skill-evals/verify-react.ts`
- `package.json`
- `package-lock.json`
- `tsconfig.agents.json`
- `tsconfig.skill-evals.json`
- `.github/workflows/agent-tooling.yml`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-28-C0/`

## 対象

- [x] 7件の`tests/agents/*.test.ts`を削除する
- [x] `tests/skill-evals/`の評価Test、隔離Fixture補助、記録出力を一式削除する
- [x] `test:agents`、Skill評価用script、不要になったSkill評価tsconfigを削除または無効な参照が残らない形へ整理する
- [x] `check:agents`は、残置するAgent buildとinstruction link checkを壊さない形へ更新する
- [x] 削除したTestの稼働中参照とroot package依存を確認し、不要な型依存だけをlockfileとともに整理する
- [x] Agent tooling CIから削除済みSkill評価Testのpath filterとbuild stepを除去する
- [x] Summaryに削除一覧、残置した`scripts/agents/`と`.agents/skills/`の理由、Validation、未確認事項を記録する

## 対象外

- `scripts/agents/`、`.agents/skills/`、`.agents/coordination/`、`requirements/`
- `implementation-tasks/`の正式Ticket本文と進捗表（Coordinatorが更新する）
- `awop-control-plane`および4 Runtime Repository
- Agentの本番相当ではない開発用CLI自体の削除・挙動変更
- 生成済み`dist/`の手動削除、Commit／Push

## 受け入れ条件

- [x] Write Scopeに列挙したAgent／Skill評価TestとFixtureが削除されている
- [x] `package.json`、lockfile、tsconfigに削除対象Testを指す稼働中のscript／include／依存が残っていない
- [x] `npm run check:agents`が残置Agent buildとinstruction link checkを完了できる
- [x] `npm run agents -- --help`が利用でき、`scripts/agents/`の実行入口を削除していない
- [x] `.agents/skills/`とProduct Sourceに変更がなく、削除理由が製品要件外であることをSummaryで説明できる
- [x] C0のWrite Scope外に変更がなく、`git diff --check`が成功している

## 検証

- [x] 削除Path・Test名の稼働中参照検索
- [x] `npm run check:agents`
- [x] `npm run agents -- --help`
- [x] 残置Agent toolingのTypeScript build／typecheck
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-28
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの現行spec Repository worktree

## Coordinator受入Evidence

- Attempt 3のReportとSummaryを回収済み。15件の削除対象、package／lockfile／tsconfig、Agent tooling CIの整理を確認した。
- `npm run check:agents`、`npm run agents -- --help`、active wiring reference audit、deleted target path/dist audit、`git diff --check` の成功を確認した。
- `docs/dev`配下の履歴的参照は稼働中配線ではなく、Write Scope外のため未変更とした。
