# AWOP-10-14/AWOP-10-15 CI Follow-up 実行Summary

- Task: `w2-pr-awop-10-parent-ci-followup`
- Agent / Run: `worker-1` / `attempt-1`
- 状態: `completed`
- 更新時刻: `2026-08-23T13:47:40Z`
- Base Commit: `224c0f0e41574cc7e4874f0e9fa48c3efa28cf31`
- Result Commit: `未Commit`

## 対象と前提

- 既存AWOP-10親PR #12のDecision Mapping／Open Decisions Workflowだけを修正した。
- 既存AWOP-10実装、Package、Test、既存Summary、AWOP-01／05／13の実装は変更していない。
- PR #12のBranch `codex/w2-awop-10-parent`とHead `224c0f0`を起点にした。

## 実行結果

- `.github/workflows/decision-mapping.yml`と`.github/workflows/open-decisions.yml`へ`npm ci`を追加した。
- 両WorkflowのDecision checker実行を、削除済み`.mjs`から`npm run build:repository-maintenance`後の`dist/repository-maintenance/.../*.js`へ切り替えた。
- Decision Mappingは24 decisions／148 ticket IDs、Open Decisionsは8件のB IDを検証できた。
- 既存Draft PR #12のみを更新し、新規PRは作成しない。

## 変更ファイル

- `.github/workflows/decision-mapping.yml`: 依存InstallとBuild済みDecision Mapping checkerを使用。
- `.github/workflows/open-decisions.yml`: 依存InstallとBuild済みOpen Decisions checkerを使用。
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-15-P4/20260823T134740Z-worker-1-ci-followup.md`: 本Summary。

## 検証

| Commandまたは確認 | 結果 | 補足 |
| --- | --- | --- |
| `git diff --check` | 成功 | Workflow差分にWhitespace Errorはない。 |
| `rg -n 'implementation-tasks/13-decisions/.*\\.mjs|check-decision-mapping\\.mjs|check-open-decisions\\.mjs' .github/workflows` | 成功 | 旧`.mjs`参照は検出されなかった。 |
| `ruby -e 'require "yaml"; YAML.load_file(...)'` | 成功 | 2つのWorkflow YAMLをParseした。 |
| `NODENV_VERSION=24.18.0 npm run build:repository-maintenance && node dist/repository-maintenance/implementation-tasks/13-decisions/check-decision-mapping.js && node dist/repository-maintenance/implementation-tasks/13-decisions/check-open-decisions.js` | 成功 | 24 decisions、148 ticket IDs、8 B IDsを確認した。 |
| `gh pr view 12 --json files,headRefOid,state,isDraft` | 成功 | base=`main`、head=`codex/w2-awop-10-parent`、Draftを確認した。 |
| `gh pr checks 12` | Push後に再確認 | Decision／Open Decisionsを含むCI再実行結果はReportへ記録する。 |

## 共有事項

### 確定事項

- Workflowは削除済み`implementation-tasks/13-decisions/*.mjs`を直接参照しなくなった。
- Decision checkerはRepositoryの既存Package／dist実行経路と同じBuild済みTypeScript出力を使用する。
- PR #12はAWOP-01、AWOP-05、AWOP-13 parent Source／Testの統合が引き続き必要であり、このFollow-upでは親実装を取り込んでいない。

### 仮定

- GitHub Actions runnerは`npm ci`で依存をInstallでき、`.nvmrc`のNode versionでPackage Scriptを実行できる前提とした。

### 未確認事項

- Workflow修正をPushした後のGitHub Actions最終結果は、Summary作成時点では未完了である。
- Dedicated PostgreSQL、macOS Credential／Network境界の実環境EvidenceはこのFollow-upの対象外である。

## BlockerとRisk

- Parent PR統合前はRepository Build／Unit Test CIが親Source不足で待機または失敗する可能性がある。

## 次のAction

- CoordinatorはWorkflow修正CommitとPR #12のCI結果を確認する。
- AWOP-01／05／13 parent統合後にPR #12の全CIを再評価する。

## Evidence

- Draft PR #12: https://github.com/ka-akehi/ai-worker-operations-platform/pull/12
- Base Head: `224c0f0e41574cc7e4874f0e9fa48c3efa28cf31`
- Workflow checker outputs: `dist/repository-maintenance/implementation-tasks/13-decisions/check-decision-mapping.js`, `check-open-decisions.js`
