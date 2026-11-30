# workflow-remaining-decision-audit-20261101 実行Summary

- Task: workflow-remaining-decision-audit-20261101
- Worker: slot-3
- Attempt: fada7fe9-f220-4242-80f1-4e86ff5ee062
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:42:30.286Z

## 実行結果

候補44件すべての条件と局所的な文脈を確認し、18ソースファイルのSHA-256が候補一覧と一致することを確認した。独立した判断が同じ失敗先に残る箇所を特定したが、周辺の短い条件とテストの網羅調査は完了していない。指摘はいずれも保守性上の改善候補であり、条件が結合されていることだけを根拠に実行時不具合とは判定していない。

## 変更Path

- なし

## 検証

- 候補一覧の各パスについてSHA-256を照合: 44候補、18ファイルすべて一致。古い候補なし。
- 候補条件、対象要件、関連スキル、既存テストを読み取り専用で確認: 44候補と、execution-validity.tsの568〜590行・600〜604行、worker-launch-gate.tsの600〜612行・619〜624行・648〜653行、verification-snapshot-acceptance.tsの172〜188行、task-workflow-production.tsの190〜198行、integration-confirmation-production-composition.tsの579〜585行・590〜592行・611〜614行・619〜623行にある周辺の短い条件を確認。周辺条件の全数調査は未実施。テスト・DB・ネットワークは契約に従い実行していない。

## Findings

- 報告（未検証）: 独立判断が残る候補: src/control-server/workflow/dashboard-cancel-cleanup-read.ts:541 cleanupCandidateは4種類の独立したcleanup結果の不正値を結合する。src/control-server/workflow/execution-management-read.ts:818 invalidateExecutionsForRestoreGenerationはgenerationと現在時刻の検証を結合する。各フィールドの同一値に対する型・範囲検証は一まとまりのまま、現在の左から右への短絡順序と同じエラーを保つ局所的な分離が候補。
- 報告（未検証）: src/control-server/workflow/execution-validity.ts:592 evaluateWaitingExecutionValidityは期待されるTask、Execution、Claim、Runner、Sessionを同一エラーにまとめる。対して563行は一つのexpectedProjectIdと各レコードのProject一致という同一軸の不変条件である。分離する場合も現行順序とEXECUTION_NOT_CURRENTを維持する。
- 報告（未検証）: src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:315 assertPersistedExploreProvenanceはEvidence所有者、発行trace、stage、payload digestを結合する。既にsameEvidenceOwnerとsameIssuedTraceは条件に入る前に両方評価されるため、分離時に後者を遅延評価してはならない。digest計算は先行条件が成立した場合に限られる。873 readContractMetadataと928 readSourceTaskGroupは行の不在と独立したProject・各識別子の一致を結合する。1177 acceptInTransactionはplanの不在、Project・Plan ID、READY状態、承認済みContract IDを結合する。1296はsourceTaskGroup、2つのproducer依存、implementationTaskの独立した不在を結合する。いずれも現行のnull確認を先頭に保ち、エラーと書込み前の失敗位置を変えない。
- 報告（未検証）: 同ファイル949 readSourceTaskGroupはcreatedAtとupdatedAtという別フィールドの検証を結合する。それぞれのinstanceofをgetTimeより先に維持する必要がある。1439、1449、1475、1485は各々一つの任意portについて、存在時のオブジェクト形状を検証する一貫した条件であり、型・null確認の短絡を維持すべき。
- 報告（未検証）: src/control-server/workflow/finalizer/finalizer-settings-execution.ts:383 createFinalizerSettingsExecutionBoundaryはoptionsの形状確認後に別々のsettings読取portとactive execution読取portを検査する。412 readActiveExecutionはProject、Task、任意Execution ID、Restore Generationを結合する。既存エラーとhasOwnの評価位置を保つ局所分離が候補。src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:494 orchestrateRemoteCloseAndDeleteもRepository一致、target種別、PR番号とbranchの不在を結合する。target種別確認後に値を確認する現行順序を維持する。
- 報告（未検証）: src/control-server/workflow/finalizer/revert-request-terminal.ts:657 rejectDirectRevertは異なる入力元の直接Revert指定を結合する。861 parseEvidenceはSnapshotとCommit・Remoteそれぞれの一致、およびdigest間の比較を結合する。各照合対象を明確に分ける余地があるが、同じ拒否と左から右への評価順序は保持する。1008の2条件は同じPULL_REQUEST targetとその証拠の照合なので、target種別を前提とする一つのまとまった不変条件として扱える。
- 報告（未検証）: src/control-server/workflow/integration-confirmation-production-composition.ts:225 integrationCandidateはrowとsummaryのProject／Taskを別々に照合する。577、587、609、617のappendReviewIntegrationObservationは、それぞれ独立したProject、Task、Execution、Repository、Snapshot、契約またはversionの照合を同じ早期returnにまとめる。現行順序と不一致時に後続の読取・digest計算・書込みを行わない性質を保つ必要がある。周辺の585行のAssigneeとwaitingInfo、608行のrow不在とstatus、611行のSnapshotとoperation、622行のdigestとresult IDも独立軸の短い混合条件として残る。
- 報告（未検証）: src/control-server/workflow/integration-confirmation-web-operation.ts:503 persistedResultは表示状態とTask version、724 requestはExecution IDの不在とRestore Generationを結合する。型確認は数値検証より前に、同じエラーとrequestPort呼出し前の拒否を保つ。216 opaqueIdentifierは単一値の形式制約であり、一つの入力不変条件。
- 報告（未検証）: src/control-server/workflow/task-workflow-production-continuation.ts:496 continueTaskWorkflowInTransactionはsource stage、Result ID、trace digest、output digestを結合する。digestはawaitを含むため、左から順に必要な場合だけ評価する現在の順序・回数を保持する。src/control-server/workflow/task-workflow-production.ts:199 isExactCompletedTaskWorkflowReplayはEvidence行のTask、Execution、Contract、Generationを結合する。ループ内の早期returnとcatchによるfalseを保持する。
- 報告（未検証）: src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:588 readCurrentExecutionは任意のRunner SessionとRestore Generationの照合を結合する。各項目のundefined確認と比較を対にし、同じstaleエラーと評価順を維持する。src/control-server/workflow/verification-snapshot/verification-snapshot-acceptance.ts:167 evaluatorReceiptMatchesBindingはProject、Repository、base commit、content identifierを結合する。周辺173〜175行のProject、Task、Execution IDも独立した照合であり、falseを返す順序を保持した局所分離が候補。
- 報告（未検証）: src/control-server/workflow/worker-launch-gate.ts:595、614 checkCommonGateはそれぞれLeaseとExecutionのProject、Task、Claim、対象IDを結合する。周辺600〜603行と619〜622行のRunnerとSessionも別の識別軸である。readAliasは順序付きで評価されるため、最初の不一致で後続アクセスを止め、各段階の既存エラー優先順位を維持する。644〜646行はRunner statusとavailabilityの有無・値から利用可能性を決める一つの状態不変条件として扱える。
- 報告（未検証）: その他の候補の現状維持: controller-restart-reconciliation.ts:465は同一statusの許容集合、dashboard-cancel-cleanup-read.ts:464は単一値の欠落・boolean・不正の三値変換、747はcleanup理由の優先順位とfallback、execution-validity.ts:563は同一Project軸、finalizer-commit-result-reconcile.ts:747とfinalizer-push-pr-result-reconcile.ts:796はそれぞれ単一repository portの形状、remote-close-delete-orchestration.ts:222は単一IDの形式、revert-request-terminal.ts:1307は単一port形状、1339は同一errorCodeの集合、timeout-retry-policy.ts:341は分類と上限に基づく一つのretry理由の優先順位を表す。これらは単に条件が長いことを理由に分割しない。
- 報告（未検証）: 既存テストの確認例: tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts:869、901はreceipt・source Result・issuanceの不一致を、951はoption getterの順序を、974と1002はTask Groupと日付評価順を扱う。tests/unit/awop-04-13-review-integration-observation.test.ts:119はTask、Execution、Session、Generation等の不一致時にcommandとfactを書かないことを検査する。tests/unit/awop-04-13-result-continuation.test.ts:806は完了済みreplay、962はExplore source Resultの関連付けを扱う。tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts:72、90はfailure分類とretry上限を扱う。これらの存在は全候補・全フィールド・同時不一致時の順序や実DB原子性の網羅を意味しない。

## Follow-up

- 周辺の短い混合条件を全数点検し、特にEvidence trace、Launch Gate、Replayの残余箇所を候補と同じ基準で分類する。
- 修正担当は既存テストを詳細照合し、getter・digestの評価順、複数条件同時不一致時のエラー優先順位、書込み抑止を保護する不足ケースだけを追加または更新する。DB境界が変わる場合は専用テストDBで必要な統合検証を行う。
- 今回の確認は候補条件と局所文脈が中心であり、各入口からDB mutationまでの完全な追跡、全要件・全テスト、不要コードおよびファイル全体の肥大化評価は未完了。
