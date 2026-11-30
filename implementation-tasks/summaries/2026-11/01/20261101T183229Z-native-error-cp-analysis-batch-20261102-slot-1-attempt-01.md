# native-error-cp-analysis-batch-20261102 実行Summary

- Task: native-error-cp-analysis-batch-20261102
- Worker: slot-1
- Attempt: bc46b1b0-ee74-4666-bea8-d78767a8c05d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T18:32:29.081Z

## 実行結果

7ファイルの指定SHA256はすべて一致した。例外の利用経路を一部追跡したが、全生成箇所からAPI・DB境界までの確認を完了できていないため、コードとテストは変更していない。既存差分は保持した。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/analysis/{incremental-analysis,map-node-rename-merge-split,task-impact,task-impact-workflow,baseline-map-draft,incremental-consistency,change-set-draft}.ts: 指定された7件のSHA256すべてが一致。
- git diff --check -- src/control-server/analysis/incremental-analysis.ts src/control-server/analysis/map-node-rename-merge-split.ts src/control-server/analysis/task-impact.ts src/control-server/analysis/task-impact-workflow.ts src/control-server/analysis/baseline-map-draft.ts src/control-server/analysis/incremental-consistency.ts src/control-server/analysis/change-set-draft.ts: 成功。既存差分を含む対象7ファイルに空白エラーなし。
- 対象unit tests、typechecks、scoped lint、DB integration tests: 未実行。実装・テスト変更はなく、対象経路の追跡も未完了。専用テストDBの安全な設定も未確認。

## Findings

- 報告（未検証）: baseline-map-draft.ts: parseBaselineMapDraftの例外はbaseline-draft-lifecycle.ts:182、baseline-draft-repository-input.ts:143、baseline-drafts/route-shared.ts:390で一律に正規化される。initial-analysis-runner-draft-ingress.ts:336では直接伝播し、initial-analysis-runner-transport.ts:831で未知エラーとして扱われる。
- 報告（未検証）: task-impact.ts: parseTaskImpactの例外はtask-impact-workflow-mapping.ts:372でRepository invariant errorに正規化される。task-impact-workflow-repository.ts:110ではtransaction内の未知エラーをRepository store-unavailable errorに正規化する。
- 報告（未検証）: map-node-rename-merge-split.ts:376は別ファミリーのMap Node Lifecycleのcodeを実際に読み取る。この別ファミリーは変更対象外。
- 報告（未検証）: map-change-set-apply-repository.ts:440-452は汎用的に例外codeを読み、P2002/P2034をversion conflict、それ以外をstore unavailableへ変換する。対象ファミリーの全到達経路と、この判定への影響は未確認。
- 報告（未検証）: requirements/08-maps.md:100-114はRemote統合後のBaseline更新と、不一致・Node同一性未確定時の承認を要求する。これらの境界を保持した変更の検証が必要。
- 報告（未検証）: 名前付きfactory・guardの検索では、7ファミリーの明示的な利用は対象実装と指定テストに見つかったが、汎用catchや間接的なcode・name・field消費の全経路を確認した証拠にはならない。

## Follow-up

- 残る全例外生成・呼出経路と汎用catchを追跡し、必要なメタデータを判定したうえで、対象実装と指定テストを変更する。
- 変更をまとめた後、対象unit tests、typechecks、scoped lint、git diff --checkを実行する。安全な専用テストDBが利用可能な場合は指定integration testsを実行し、利用できない場合は未検証として報告する。
