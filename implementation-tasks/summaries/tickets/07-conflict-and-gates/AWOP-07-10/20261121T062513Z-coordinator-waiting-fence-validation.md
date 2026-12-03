# AWOP-07-10 親子受領とWAITING条件の再検証

- Worker: `coordinator`
- Attempt: 手動検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-21T06:25:13Z

## 実行結果

前回報告の指摘を受け、正規の子Taskを対象とする予約共有は維持し、通常のWAITING受領条件を保つよう判定を絞った。基準 `926772f`、ローカル作業ブランチ `codex/awop-07-10-restore-child-receipt`、現行差分SHA-256 `cede4780766910d1bbee227bdd24c31fe664bb2406c3f0330e16bb184421f431`。

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts`
- `tests/integration/awop-07-10-production/child-task-replan.test.ts`

## 検証

- 使い捨てPostgreSQLの6スイート39件が成功、失敗・skipともに0。子Task再計画8、Claim9、重複競合2、並行10、子Task受領7、WAITING3。
- 追加ケースを初回修正の一時コピーで再実行し、無関係Taskに期待した受領拒否が出ず失敗することを確認。修正後は同ケース内で無関係Task、Lease保持中の候補、担当者の回答待ちを拒否し、Lease解放後に依存待ちの正規子Taskを受領した。
- 最終差分の `npm run typecheck:control-plane-tests`、対象3ファイルのESLint、`git diff --check` が成功。

## Findings

- 同一Projectの無関係な独立Taskは、依存待ちの親にLeaseがない場合も通常の受領可否を迂回できない。重複予約の無関係Taskには既存の競合コードを保つ。
- 親がWAITINGでLeaseを持つ場合、解放済み・再開前・依存待ちを確認する。Leaseなしの例外は親に実Leaseが存在せず、現世代のClaim、Execution、保持予約と、確定提案・依存を照合できる場合に限定する。
- 既存ケースの期待値には変更なし。 [前回の報告](20261121T061511Z-slot-1-attempt-02.md)

## Follow-up

- ローカル修正と実DB検証。手動Product DBワークフローでの再確認は未実施。
