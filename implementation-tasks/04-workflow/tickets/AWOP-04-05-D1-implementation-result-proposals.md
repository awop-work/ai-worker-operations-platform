# AWOP-04-05-D1: Implementation Resultと停止Proposal

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-05-D0
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/implementation-worker-result/`（D0 Commandを読み取り入力として扱うImplementation Result、範囲追加の停止Proposal、子WorkerのTask Proposalの型・入力検査だけ）
- `tests/unit/awop-04-05-d1-implementation-result-proposals.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。D0のCommand Source、既存のRunner／Claim／Lease／Task処理、永続化、Git／Process操作、Worker起動、Ticket状態、共有設定は変更しない。Proposalはデータとして返すだけにし、範囲追加や子Worker起動を実行しない。

## 目的

Worker Resultへ変更識別情報、Validation、未確認事項を構造化し、範囲追加や子Worker要求を直接実行せずProposalとして返す。

## 対象

- [x] 変更概要、差分識別情報、追加Test、未確認事項をResultへ含める
- [x] 範囲追加が必要なら変更前に停止Proposalを返す
- [x] 子Worker要求をTask Proposalとして返す
- [x] Contract外・不要変更を完了Resultから拒否する

## 受け入れ条件

- [x] 範囲追加前に停止Proposalを返す
- [x] Workerが子Workerを直接起動しない
- [x] Task、Execution、Contract VersionをResultから追跡できる

## 検証

- [x] Result／Proposal Unit Test

## Coordinator受入記録（2026-09-14）

- Worker-1 attempt-01の`completed` Reportを確認し、変更PathがWrite Scope内のResult契約Source／Indexと専用Unit Testの3件だけであることを確認した。
- ResultはD0 Commandを再検証し、Task／Execution／Contract VersionのTrace、変更概要、差分識別情報、追加Test、未確認事項を保持する。Contract／Execution Scope外の変更、失敗Validation、不要変更を完了Resultから拒否する。
- Scope拡張時の停止Proposalと子Task Proposalはデータとして返し、Process操作、Worker起動、Task作成を実行しない。専用Unit Test 5/5、Scoped TypeScript、Targeted ESLint、`git diff --check`が成功したため受入れた。
