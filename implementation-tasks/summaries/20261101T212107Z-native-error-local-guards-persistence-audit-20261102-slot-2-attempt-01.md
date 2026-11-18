# native-error-local-guards-persistence-audit-20261102 実行Summary

- Task: native-error-local-guards-persistence-audit-20261102
- Worker: slot-2
- Attempt: 24be661c-c378-43b6-a632-a31d5148e7c8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T21:21:07.788Z

## 実行結果

22件すべての指定SHA256が一致し、名前付きguardの参照を確認した。いずれもproduction内で使用されている。一方、各errorのmetadataから最終的なproduction分類までの追跡が未完了のため、安全な簡素化候補の確定には至っていない。各項目の判定は未解決とする。

## 変更Path

- なし

## 検証

- inventoryの各sha256と対応するsrc配下のファイルを照合: 22件すべて一致。
- srcおよびtestsで22個のguard名を検索: 全guardにproduction内の参照がある。テストは実行していない。

## Findings

- 報告（未検証）: 共通: src/shared/error-family.ts:2では各familyの発行済みobjectをWeakSetで識別し、指定nameをErrorに設定する。単なるcodeやnameの一致とは異なる。src/control-server/runner-transport/task-transport.ts:318では任意のobjectのcodeを読み、同:327ではErrorのcause内のcodeも診断に使うため、名前付きguardへの外部参照がないことだけを根拠にmetadataを削除できない。
- 報告（未検証）: isAuditEventStoreError — 未解決。src/control-server/persistence/audit-event-store.ts:316で既知errorを再throwする。tests/unit/audit-event-store.test.ts:253とtests/load/database-fair-dispatch-cancel-diagnostics.ts:61にも参照がある。同ファイル:46はSQL・ID・payload・DB messageを出さない境界を明記し、:127-147はprivateなserialization retry signalを保持する。
- 報告（未検証）: isCancelRevertBindingRepositoryError — 未解決。src/control-server/persistence/cancel-revert-binding-repository.ts:987-989のmapErrorで既知errorを再throwし、別のevidence errorと区別する。
- 報告（未検証）: isCancelReviewRepositoryError — 未解決。src/control-server/persistence/cancel-review-repository.ts:623,856で再throwする。tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:391以降はidentityとversion conflict等のcodeを検査する。
- 報告（未検証）: isClarifyingQuestionRepositoryError — 未解決。src/control-server/persistence/clarifying-question-repository.ts:911-919のisKnownErrorを通して再throwする。tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:516以降にも参照がある。
- 報告（未検証）: isConfirmationCodeRepositoryError — 未解決。src/control-server/persistence/confirmation-code-repository.ts:190で入力parserにも渡され、:352,450,497,546,572,604,645で例外を分類する。:349-358ではtransaction競合をnull、既知errorを再throw、それ以外をstore unavailableに分ける。tests/unit/confirmation-code-repository.test.ts:417,716にも参照がある。
- 報告（未検証）: isConflictDecisionRepositoryError — 未解決。src/control-server/persistence/conflict-decision-repository.ts:196,297,386で再throwし、:387でgeneration fence errorも別扱いする。tests/unit/awop-07-03-conflict-decision.test.ts:486以降とtests/integration/awop-07-03-conflict-decision-persistence.test.ts:200に参照がある。
- 報告（未検証）: isDashboardOperationReadSerializationError — 未解決。src/control-server/persistence/dashboard-operation-read-serializer.ts:528,542で再throwする。tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:543以降に参照がある。
- 報告（未検証）: isHumanGateDecisionRepositoryError — 未解決。src/control-server/persistence/human-gate-decision-repository.ts:1077,1399で再throwし、:1078でgeneration fenceも別扱いする。tests/integration/awop-07-07-c2-gate-auth-race.test.ts:319とtests/integration/awop-08-09-c0-map-change-approval-version.test.ts:299に参照がある。
- 報告（未検証）: isHumanGateReadRepositoryError — 未解決。src/control-server/persistence/human-gate-read-repository.ts:358で再throwする。
- 報告（未検証）: isHumanGateResubmissionRepositoryError — 未解決。src/control-server/persistence/human-gate-resubmission-repository.ts:459で再throwし、:460でgeneration fenceも別扱いする。
- 報告（未検証）: isIntegrationConfirmationEvidenceRepositoryError — 未解決。src/control-server/persistence/integration-confirmation-evidence-repository.ts:242,648,659で再throwする。tests/unit/version-guard.test.ts:57には当該error familyの生成テストがある。
- 報告（未検証）: isMapChangeApprovalGateRepositoryError — 未解決。src/control-server/persistence/map-change-approval-gate-repository.ts:379で再throwする。
- 報告（未検証）: isMapChangeApprovalReaderError — 未解決。src/control-server/persistence/map-change-approval-reader.ts:1193で分類する。同:828-843にはstore依存不備時のTypeErrorがあり、startup時の挙動も別途考慮する必要がある。
- 報告（未検証）: isMapChangeSetApplyRepositoryError — 未解決。src/control-server/persistence/map-change-set-apply-repository.ts:447で再throwし、:448でgeneration fenceも別扱いする。tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:827以降に参照がある。
- 報告（未検証）: isProjectListReadModelError — 未解決。src/control-server/persistence/project-list-read-model.ts:340-343では発行済みerrorを再throwし、その他を固定message・codeのerrorへ変換する。同:19-23はname、message、codeを設定し、src/auth/server-bootstrap.ts:1738がproductionでread modelを構成する。tests/unit/project-list-read-model.test.ts:424はidentityを検査する。既知errorを再生成する変更は同一objectとstackを変えるため、等価性は未確認。
- 報告（未検証）: isProjectSettingsReadRepositoryError — 未解決。src/control-server/persistence/project-settings-read-repository.ts:844,867で分類する。
- 報告（未検証）: isProjectSettingsUpdateRepositoryError — 未解決。src/control-server/persistence/project-settings-update-repository.ts:352-360は既知errorを再throwし、Prisma P2034をversion conflict、それ以外をunavailableに分ける。同:281-287は依存不備にTypeErrorを投げる。
- 報告（未検証）: isExecutionPolicySnapshotRepositoryError — 未解決。src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts:516で再throwし、:511では別途codeを読む。
- 報告（未検証）: isProviderPermissionRepositoryError — 未解決。src/control-server/persistence/provider-permission-repository.ts:747-748の共通error処理で再throwし、:1268-1406の複数のrepository操作がその処理を使う。
- 報告（未検証）: isTaskContractRepositoryError — 未解決。src/control-server/persistence/task-contract-repository.ts:231-232でrepository errorとcontract validation errorを判別する。tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:483でidentityを検査する。
- 報告（未検証）: isVerificationSnapshotRepositoryError — 未解決。src/control-server/persistence/verification-snapshot-repository.ts:1293,1310,1331で分類する。tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:468以降およびtests/integration/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts:275に参照がある。
- 報告（未検証）: isWorkflowEvidenceRepositoryError — 未解決。src/control-server/persistence/workflow-evidence-repository.ts:294,559で分類する。tests/unit/awop-04-12-workflow-evidence-guard.test.ts:82-101はidentityとbinding mismatch・store unavailableのcodeを検査する。

## Follow-up

- 各familyの生成code、name、field、causeと、それらを受け取るproduction経路を入口から最終分類まで追跡する。関連requirementsと認可・transaction・privacy・startup条件も照合したうえで、候補ごとの最小変更と必要な検証を確定する。
