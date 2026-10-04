# AWOP-05-10-R41: Agent Tooling CIのBuild参照先修正

- 状態：DONE
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：開発用Agent ToolingのCI整合
- 依存：AWOP-05-10-R29（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

仕様PR #242のAgent Tooling CIはcheck:agents成功後、古いdist/repository-agents/scripts/agents/coordination.js参照によりMODULE_NOT_FOUNDで失敗した。現agents:buildの正本に合わせた最小のWorkflow修正を行い、bootstrapの_validateとユーザー入口の検証を保持する。Session再起動や停止、Runtime破棄、製品コード変更はしない。

## Write Scope

- `.github/workflows/agent-tooling.yml`

Coordinatorの正式Ticket・Summary・README・進捗文書は編集しない。通常Checkout、他者差分、秘密・DB・外部サービス、Commit／Pushは操作しない。

## 検証・引渡し

package.jsonとBuildの出力先を確認する。npm run check:agents、Workflowと同一のbootstrap validation command、npm run agents -- --help、diff checkを確認する。bootstrap実行がRuntimeを生成する場合は隔離された検証用Rootに限定し、現稼働SessionやRuntimeに干渉しない。既存成功済みBuildを利用できるが正しい参照先の実在とcommand成功を必須とする。

## 受け入れ条件

- [x] Workflowが現Build出力を参照し、MODULE_NOT_FOUNDを解消する
- [x] bootstrap _validateとCLI helpを維持し、各Commandが成功する
- [x] 変更はCI参照先だけで、Session・Ticket・製品挙動を変更しない

## Coordinator準備

R29はDONE、現BuildとCIの参照不一致が確定しており外部前提なし。Spec Group BranchのWorkflow ScopeはcleanでR40のControl Plane Scopeと重複しない。固定Workerの空きを確認しREADYにした。

## Coordinator受入

completed Reportと一行だけのWorkflow差分を確認・回収。現Build symlink参照とmain判定の整合を確認した。check:agents 15件、instruction links、隔離bootstrapのcoordination state valid、CLI help、diff check成功。現Session・Runtimeを変更せず三ACを満たす。最終PR HeadでCIを再確認する。
