# parity-http-browser-map 実行Summary

- Task: parity-http-browser-map
- Worker: slot-3
- Attempt: e076d591-2960-4cc2-af3b-666139b1c0b8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:53:19.677Z

## 実行結果

81a55d6 を静的に比較した。7操作の主な効果を確認し、startBaselineAnalysis で Runner への委譲に関する具体的な差を確認した。各操作の全分岐・応答項目の同等性までは確認していない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree 81a55d6: 指定コミットの対象ソースを読み取り専用で確認。実行・HTTP probe・テストは行っていない。現在の HEAD は指定コミットとは異なるため、対象ファイルは git show で参照した。

## Findings

- 報告（未検証）: readProjectMap — TS は map read owner で Map Root・Version を読み、通常表示または repository view を返す。Rust も同じ選択と projection を返す。具体的な差は未特定。TS: src/app/api/projects/[projectId]/maps/route-implementation.ts:48、src/control-server/persistence/project-map-read-model-reader.ts:101; Rust: crates/awop-control-plane/src/browser_maps.rs:81。
- 報告（未検証）: readBaselineAnalysisSetup — TS は setup owner の選択 repository・runner・initialAnalysis を返し、Rust も repository、runner、進捗、canStart と disabledReason を組み立てる。具体的な差は未特定。TS: src/app/api/projects/[projectId]/baseline-analysis/setup-read.ts:33、src/control-server/persistence/project-dashboard-read-model-reader.ts:1006; Rust: crates/awop-control-plane/src/browser_baseline_analysis.rs:275。
- 報告（未検証）: startBaselineAnalysis — TS は binding を発行し、CLAIMED なら draft 情報を返し、それ以外は delegateOnce の成功後に STARTED を返す。Rust は binding の作成・再利用と RESUMABLE を実装するが、HTTP 処理内で委譲を呼ばず delegation state を ACCEPTED にして STARTED を返す。Runner 側での後続取得の有無はこの比較では未確認。TS: src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:594、src/control-server/analysis/initial-analysis.ts:996、src/control-server/analysis/initial-analysis.ts:1070; Rust: crates/awop-control-plane/src/browser_baseline_analysis.rs:405、crates/awop-control-plane/src/browser_baseline_analysis_start.rs:145。
- 報告（未検証）: readBaselineDraftByQuery — TS と Rust は draftId 指定で Baseline Draft とその history を返し、存在しなければ not found とする。具体的な差は未特定。TS: src/app/api/projects/[projectId]/baseline-drafts/route-implementation.ts:53、src/control-server/persistence/baseline-draft-repository-store.ts:83; Rust: crates/awop-control-plane/src/browser_baseline_draft.rs:206、crates/awop-control-plane/src/browser_baseline_draft.rs:262。
- 報告（未検証）: readBaselineDraft — TS と Rust は item ID から Draft と history を返す。Rust は両方を同一 Repeatable Read transaction で読むが、TS owner はそれぞれ別の read/history 呼び出しを行うため、同時更新時の snapshot は一致するとは限らない。TS: src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route-implementation.ts:158、src/control-server/persistence/baseline-draft-repository-store.ts:83; Rust: crates/awop-control-plane/src/browser_baseline_draft.rs:220。
- 報告（未検証）: editBaselineDraft — TS lifecycle と Rust は DRAFT の content・version を更新し、history と audit を記録して draft/history を返す。競合・入力全分岐の同等性は未確認。TS: src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route-implementation.ts:351、src/control-server/persistence/baseline-draft-repository-transaction.ts:190; Rust: crates/awop-control-plane/src/baseline_draft_edit.rs:228、crates/awop-control-plane/src/baseline_draft_edit.rs:347。
- 報告（未検証）: transitionBaselineDraft — TS と Rust は SUBMIT と CONFIRM を扱い、draft・history・audit を更新し、CONFIRM 時に map を publish する。出版物の全項目と競合分岐の同等性は未確認。TS: src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route-implementation.ts:410、src/control-server/analysis/baseline-draft-lifecycle.ts:244、src/control-server/persistence/baseline-draft-map-transaction.ts; Rust: crates/awop-control-plane/src/baseline_draft_edit.rs:237、crates/awop-control-plane/src/baseline_draft_edit.rs:358。

## Follow-up

- startBaselineAnalysis の Rust binding が Runner に後続取得される経路と、TS の delegateOnce と同じ開始結果になる条件を別途静的に確認する。
- 必要に応じて setup・map・confirm publication の応答項目と主要な失敗分岐を追加比較する。
