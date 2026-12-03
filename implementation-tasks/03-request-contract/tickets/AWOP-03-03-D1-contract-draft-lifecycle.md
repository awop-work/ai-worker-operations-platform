# AWOP-03-03-D1: Contract Draft lifecycle・Supervisor結合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2、`requirements/07-conflict-and-gates.md` 10.2
- 対応AC：AC-01、AC-15のTask化前条件
- 親チケット：AWOP-03-03
- 依存：AWOP-03-03-D0、AWOP-03-01、AWOP-03-02

## 目的

D0のClarifying Gateを満たしたRequestだけからContract Draft候補を保存し、差し戻し、遅延Result、古いDraftを安全に扱う。

## 対象

- [ ] Supervisor提案をDraft候補Schemaとして検証・保存する
- [ ] 必須情報がそろった場合だけCONTRACT_DRAFTへ遷移する
- [ ] Draft差し戻しをCLARIFYINGへ戻す
- [ ] 差し戻し後の古いDraftを承認対象から除外する
- [ ] 遅延Supervisor Resultを現在Request状態とVersionで検査する
- [ ] Supervisor MockとのIntegration Testを追加する

## 対象外

- Explore Task、意味上のConflict Review、Supervisor本体
- Requester Approval
- 画面、Runner、Map、Human Gate、Cancel、横断E2E

## 受け入れ条件

- [ ] D0の未解決項目が残るRequestからDraftを保存できない
- [ ] Supervisor出力だけで状態を変更せずServerが遷移を検査する
- [ ] 差し戻し後の古いDraftを承認対象にできない
- [ ] 遅延Resultが現在状態やVersionを巻き戻さない

## 検証

- [ ] Supervisor MockとのIntegration Test
- [ ] 遅延Result、古いDraft、差し戻し、状態競合の否定Test

## 実装メモ

D0のClarifying Schemaと状態Gateを正本とし、Draft側へ別の未解決判定を複製しない。ApprovalはAWOP-03-05へ残す。

## Write Scope

- `prisma/models/request-contract.prisma`：Contract Draft候補のモデル／関係だけを追加する
- `prisma/migrations/00000000000030_awop_03_03_contract_draft_lifecycle/`：上記Schemaの前進Migrationだけを追加する
- `src/control-server/persistence/contract-draft/`：Draft候補のServer検証・保存・差し戻し・現行Version判定
- `src/control-server/persistence/request-repository.ts`：D0の挙動を壊さない最小限のDraft遷移接続だけを追加する場合に限る
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`：Draft候補への引き渡しContractだけを追加する
- `src/control-server/request/supervisor/requester-runner-supervisor.ts`：Draft候補のServer検証呼出しだけを追加する
- `tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts`
- `tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts`
- `tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts`：DRAFTの`requestVersion`必須化に伴う既存fixture更新だけ
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-03-D1/`：Worker Summaryだけ

既存のD0 Clarifying実装・Migration、承認済みContract Version／Approval、API／画面／Runner／Human Gateは変更対象外とする。D1で既存D0境界を変更した場合は、D0の既存局所Testを再確認する。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-03-03`
- Integration target：`awop-control-plane:main`（開始Base `b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`、所有者はCoordinator
- Group Worktree：Agent Tooling管理の`control-plane` Session Worktree
- Child：`AWOP-03-03-D1`。D0は受入済みで、D1受入後に親の統合受入を行う
- 並行境界：Request／Contract DraftとMigration `00000000000030`だけを変更し、Task-state、Command Outbox、C0／C1、他親GroupのScopeには触れない
