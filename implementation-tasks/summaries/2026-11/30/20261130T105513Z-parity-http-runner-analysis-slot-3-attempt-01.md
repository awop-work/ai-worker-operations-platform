# parity-http-runner-analysis 実行Summary

- Task: parity-http-runner-analysis
- Worker: slot-3
- Attempt: f904c082-f26b-49f9-a101-dd0bbaa7f09e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:55:13.277Z

## 実行結果

81a55d6の3操作を静的に比較した。各操作の効果と、確認できた差分または比較範囲の限界を報告する。

## 変更Path

- なし

## 検証

- git show 81a55d6:<対象ファイル>、git grep: 指定リビジョンのソースを読み取り専用で確認。実行時検証は行っていない。

## Findings

- 報告（未検証）: reportRunnerInitialAnalysisProgress — TSはrouteからreportProgressを呼び、analysisBindingのprogressReport・開始／報告時刻・versionを更新し、同一replayは204で受理する。Rustもanalysis_bindingsを同様に更新し、replayを204で受理する。差分はこの範囲では特定しておらず、全入力の同値性は未確認。証拠: src/app/api/runner/v1/initial-analysis/progress/route.ts:24、src/control-server/runner/initial-analysis-progress.ts:123、crates/awop-control-plane/src/runner_initial_analysis_progress.rs:151。
- 報告（未検証）: claimRunnerInitialAnalysis — 両者とも候補bindingを読み、commandを含むCLAIMEDまたはEMPTYを返し、claim自体はbindingを書き換えない。TSはtaskId付き候補をcommandに含めるが、Rustは選択した候補にtask_idがあると503を返す。証拠: src/app/api/runner/v1/initial-analysis/claim/route.ts:31、src/control-server/runner/initial-analysis-production-transport.ts:132、crates/awop-control-plane/src/runner_initial_analysis_claim.rs:142。
- 報告（未検証）: sendRunnerInitialAnalysisMessage — 両者ともresultでdelegationを完了またはSAFE_STOPPEDとしてbindingを失効させ、draftではbindingをCLAIMEDにしてdraft・履歴・auditを保存し、成功時204を返す。Rustのbinding読取はresultを含めtask_id IS NULLに限定する一方、TSのresult処理には同じ制限がないため、task付きbindingのresultはRustで409となる。証拠: src/app/api/runner/v1/initial-analysis/messages/route.ts:40、src/control-server/runner/initial-analysis-runner-transport.ts:615、src/control-server/runner/initial-analysis-runner-draft-ingress.ts:294、crates/awop-control-plane/src/runner_initial_analysis_messages.rs:123、crates/awop-control-plane/src/runner_initial_analysis_draft.rs:126。

## Follow-up

- なし
