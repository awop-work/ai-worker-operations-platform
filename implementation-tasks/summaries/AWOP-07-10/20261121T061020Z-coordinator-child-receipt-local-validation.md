# AWOP-07-10 子Task受領修正のローカル検証

- Worker: `coordinator`
- Attempt: 手動検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-21T06:10:20Z

## 実行結果

Control Planeのローカル作業ブランチ `codex/awop-07-10-restore-child-receipt` に、#91で失われた親子受領の判定を復元した。基準は `926772f`、最終差分のSHA-256は `c7759191e658b095af94810ae4b59bc54630677c1b239b1048877247e38acf2d`。

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts`

## 検証

- 使い捨てPostgreSQLで既存ケース38件が成功、失敗・skipともに0。各suiteの前に既存resetを実行し、Jitiを使って直列で確認した。
- 子Task再計画7、Claim9、競合・並行2と10、子Task受領7、WAITING3。最終差分で子Task再計画の7件を再実行し、全件成功。
- 最終差分の `npm run typecheck:control-plane-tests`、変更2ファイルのESLint、`git diff --check` が成功。

## Findings

- 正規の子Taskが親の予約範囲内を受領し、親子の予約はいずれもHELDとして残る。同じ範囲を要求する無関係なTaskは予約競合で拒否され、READYのまま残る。テスト本文は変更していない。
- 受領の例外は永続化済み提案、親Execution、同一Project・Plan、FINISH_TO_START、親子の状態とWRITE予約の包含を照合する。Leaseなしの依存WAITINGも既存のClaimとExecution・予約を照合する。

## Follow-up

- この作業の範囲はローカル修正と実DB検証。手動Product DBのGitHub再実行は未実施。
