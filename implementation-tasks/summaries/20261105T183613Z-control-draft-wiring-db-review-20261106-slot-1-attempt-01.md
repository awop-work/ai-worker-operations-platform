# control-draft-wiring-db-review-20261106 実行Summary

- Task: control-draft-wiring-db-review-20261106
- Worker: slot-1
- Attempt: cbd2148d-8bd0-4b47-9454-0ba9dc4da808
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T18:36:13.907Z

## 実行結果

Verified Impact の Draft 受理から Runner HTTP 応答までと、関連する実 PostgreSQL テストを調査した。Draft 保存後の検証失敗は確認できたが、Evidence または先行 Impact の書き込み後に失敗させる対象経路の実 DB テストは見つからなかった。production runtime の最上位 composition は指定された読取範囲外のため、接続全体の確認は未完了。

## 変更Path

- なし

## 検証

- 指定された src/control-server、src/app、tests および要件文書の静的調査: 完了。ファイル変更、DB 接続、ネットワーク接続、テスト実行は行っていない。

## Findings

- 報告（未検証）: 観察: requirements/08-maps.md:66,168,196,205 は Control Server に形式・権限・参照先・Map Version の検証を求め、Task Impact に Evidence 参照を要求する。
- 報告（未検証）: 観察: src/control-server/workflow/task-workflow-production.ts:142,230 は IMPACT_REVIEW の結果を解析し、呼び出し側の transaction 内で OperationResult と workflow Evidence を保存して continuation を呼ぶ。src/control-server/workflow/task-workflow-production-continuation.ts:499 は acceptWorkflowImpactInTransaction を TASK_WORKFLOW_IMPACT_ACCEPTANCE_FAILED で包む。src/control-server/persistence/task-impact-workflow-prisma.ts:529 は現在の context と発行済み context を照合し、Draft 作成後に node 網羅性を検証し、各 Impact の Evidence 作成と PLANNED から VERIFIED への binding を行う。src/control-server/runner-transport/task-transport.ts:2808 の production 経路が再認可を含む Serializable transaction を所有する。
- 報告（未検証）: 観察: SupervisorImpactDraft の内部 failure は src/control-server/analysis/supervisor-impact-draft.ts:62,117 の WeakMap に code と field を保持する。契約の MAP_VERSION_CONFLICT、NODE_NOT_FOUND、SCOPE_VIOLATION は同名の SUPERVISOR_IMPACT_DRAFT_*、結果不正は RESULT_INVALID、その他は INPUT_INVALID に写され、元の field が保持される。これらは通常の Error の公開 code プロパティではない。
- 報告（未検証）: 観察: 独立した createChangeSetDraftIngress は src/control-server/analysis/change-set-draft-ingress.ts:111 と change-set-draft-ingress-policy.ts:226 で、node 不在を CHANGE_SET_DRAFT_INGRESS_SUPERVISOR_IMPACT_NODE_NOT_FOUND / supervisorImpact、Map Version 競合を MAP_VERSION_CONFLICT / mapVersion、scope 違反を PROJECT_SCOPE_DENIED / supervisorImpact、その他の Supervisor 不正を SUPERVISOR_IMPACT_INVALID / supervisorImpact に変換する。repository の Task-Repository 競合は TASK_REPOSITORY_CONFLICT / taskRepository、未知の保存例外は STORE_UNAVAILABLE / field なし。これらの短縮表記にはいずれも CHANGE_SET_DRAFT_INGRESS_ 接頭辞が付く。ただし指定範囲での参照検索では、この独立 ingress の呼び出し元はテストのみであり、Verified Impact の production 経路は別の saveWorkflowImpactDraftInTransaction を使う。
- 報告（未検証）: 観察: production の Impact 受理中の例外は continuation で TASK_WORKFLOW_IMPACT_ACCEPTANCE_FAILED に包まれる。task-transport.ts:2753,2825 は transaction conflict または認識済み validation persistence failure を TASK_TRANSPORT_UNAVAILABLE に、それ以外を TASK_TRANSPORT_INGRESS_REJECTED に分類する。内部 diagnostic は RESULT_WORKFLOW と固定 step code を使い、許可されない cause code は UNCLASSIFIED。事前解析での予期しない例外は TASK_WORKFLOW_SUPERVISION_FAILED が diagnostic の fallback。HTTP route src/app/api/runner/v1/messages/route.ts:43 はそれぞれ 503、409 を返し、body は error code のみで field を返さない。route まで到達した未知の例外は TASK_TRANSPORT_UNAVAILABLE / 503 にフォールバックする。認証失敗は 401、入力不正は 400、session stale は 409、成功は 204。
- 報告（未検証）: 観察: tests/integration/awop-04-13-result-continuation.test.ts:279 の実 DB ケースは無関係 node の Supervisor 結果を拒否し、MapChangeSet が 0 件、Impact が PLANNED のままと確認する。ただし payload 作成時の参照検証で失敗する可能性があり、Draft 書き込み後の失敗を実証していない。発行後に Impact を変更したケースも Draft 保存前の context 照合で拒否される。同テストの成功ケースは Draft 1 件と VERIFIED Impact を確認する。
- 報告（未検証）: 観察: tests/integration/awop-04-13-result-continuation.test.ts:398,469 の後段障害ロールバックはそれぞれ Explore 子 Task 作成と Implementation の後続 enqueue に関するもので、Impact Draft 受理の証明ではない。tests/integration/awop-04-13-initial-impact-baseline.test.ts:200 は Baseline Draft confirm の audit append に例外を注入し、MapRoot version 0、MapVersion 0、Impact Map Node 0、Evidence 0 を確認する実 DB テストだが、対象の Verified Impact Draft ingress とは別 transaction である。tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3130 にも Baseline confirm の audit 失敗後に SUBMITTED 状態と MapVersion 0 を確認する実 DB ケースがある。同ファイルの他の rollback ケースは cloneState を用いる模擬 DB である。
- 報告（未検証）: 提案: tests/integration/awop-04-13-result-continuation.test.ts:279 の既存 fixture、throughPassingValidation、claim と IMPACT_REVIEW association を再利用し、2 件の Planned Impact を用意する。acceptTaskWorkflowResult の transactionRunner で実 Prisma transaction client を包み、2 件目の Evidence 作成時または 2 件目の binding 時に明示的な例外を注入する。1 件目の Evidence と VERIFIED 更新まで到達したことを transaction 内で確認してから失敗させ、transaction 外で Draft と新規 Evidence・OperationResult が存在せず、両 Impact が元の PLANNED と元の validationEvidenceId のままであることを確認する。これにより Draft 保存後、Evidence 保存後、先行 Impact 更新後を一つの実 DB テストで検証できる。通常の HTTP 分類も検証するなら transport 経由の別テストが必要。
- 報告（未検証）: 未確認: 現行の無関係 node テストが Draft insert に到達するかの実行時確認、および Prisma の各具体的な障害が transaction conflict と判定される範囲は静的調査だけでは確定していない。実 DB テストは RUN_DATABASE_INTEGRATION=1 と専用 TEST_DATABASE_URL が必要であり、最終統合実行は依頼に従い延期する。

## Follow-up

- 最上位 production composition の確認が必要な場合は、指定読取範囲に src/instrumentation と関連 runtime composition を追加する。
