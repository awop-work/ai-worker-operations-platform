# review-impact-draft-product-dec02 実行Summary

- Task: review-impact-draft-product-dec02
- Worker: slot-1
- Attempt: 8f4126e4-9770-43d3-af68-b8f269e6ece0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:39:12.626Z

## 実行結果

26d9455 の旧経路と 81a55d6 の Rust 製品経路をソースで照合した。Workflow の既存 Planned Impact を検証して保存する経路には対応がある。一方、汎用 Draft ingress と Proposed Node・Edge を含められる独立 Supervisor ingress については、指定された Rust 読取範囲で対応する通常入口を確認できなかった。同一入力による実測は行っていないため、完全な等価性は未判定。

## 変更Path

- なし

## 検証

- ソース確認: 26d9455 change-set-draft-ingress-input.ts:35–139、142–150: normalizeChangeSetDraftIngressInput は旧 ingress の呼出元に対し、許可フィールド、draft/payload/message の排他、Project・message の紐付けと Draft payload を検査して正規化する。更新・保存なし。再 export は hasOwnDataProperty、isPlainRecord、optionalField、readDataProperty、parseMapChangeSetDraftPayload。Rust Workflow の入力形式は別で、汎用入力の対応は未確認。
- ソース確認: 26d9455 change-set-draft-ingress-policy.ts:39–202: 実行時 export は isAllowedAuthorization、assertMessageDigest、validateCurrentMapVersion、buildMapChangeSet、assertDependencies、mapDraftPersistenceError。旧 ingress が認可結果、digest、CURRENT 版と repository/kind/SHA、関連制約、依存、保存例外を扱う純粋な検査・変換で、更新・保存なし。Rust Workflow は異なる lease・receipt・context 検査を使い、これらの独立 API の一対一対応は未確認。
- ソース確認: 26d9455 change-set-draft-ingress.ts:160–314、persistence/map-change-set-draft.ts:528–559,646–668: createChangeSetDraftIngress の ingest は正規化、TASK_EXECUTE 認可、現行 Map 検査後に repository.create を呼び、Prisma 実装は Serializable transaction で版と Task/Repository を再確認して MapChangeSet を保存する。Rust impact review は Code Graph Draft や message 入力を受ける同操作ではなく、対応する通常入口は未確認。
- ソース確認: 26d9455 change-set-draft-ingress.ts:206–310、81a55d6 runner_workflow_impact_review.rs:128–170: ingestSupervisorImpact は上記 Draft に server context と Supervisor 結果を結合し、Proposed identity の重複・既存 canonical identity を検査して保存する。Rust proposal は既存 Node の全件一致のみを受け、Edge と未確認項目を拒否するため、独立 ingress の同等操作とは判定できない。
- ソース確認: 26d9455 change-set-draft-ingress.ts:47–77、persistence/task-impact-workflow-prisma.ts:463–497、81a55d6 runner_workflow_impact_review.rs:89–125,174–218: saveWorkflowImpactDraftInTransaction は再構築した context と結果を結合し、workflowVerification 必須、未確認項目・Edge 空、全 Node EXISTING を検査して DRAFT MapChangeSet を保存する。旧呼出元は発行済み context と全 Planned Node の一致を確認する。Rust accept_review は context 一致と全 Node を検査し、map_change_sets に DRAFT を保存、evidence 作成と task_impacts の PLANNED→VERIFIED 更新を同 transaction で行う。限定された Workflow 経路で対応あり；同一入力での保存値・競合結果は未実測。
- ソース確認: 26d9455 supervisor-impact-draft.ts:141–215、81a55d6 runner_workflow_impact_context.rs:25–89、runner_workflow_impact_review.rs:89–170: selectSupervisorImpactContext は Task/Node/scope/Evidence を選択し、parseSupervisorImpactDraftResult は提案結果を解析し、createSupervisorImpactChangeSetPayload は Project/Repository/Task/Map Version を結合する。各関数自体は更新・保存しない。Rust は CURRENT Impact Map と PLANNED Impact を DB から読み、発行済み context と比較し、制限された結果から proposal を構築する。Workflow の部分対応であり、汎用入力全体の等価性は未確認。
- ソース確認: 26d9455 supervisor-impact-draft.ts:23–32、change-set-draft-ingress-contract.ts:18–32、change-set-draft-ingress.ts:148–152: Supervisor の実行時定数は SUPERVISOR_IMPACT_DRAFT_{INPUT_INVALID,RESULT_INVALID,SCOPE_VIOLATION,NODE_NOT_FOUND,MAP_VERSION_CONFLICT}_CODE。ingress は contract の CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY、CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME、CHANGE_SET_DRAFT_INGRESS_{INPUT_INVALID,ALLOWLIST_VIOLATION,PROJECT_SCOPE_DENIED,AUTHORIZATION_DENIED,MAP_VERSION_INVALID,MAP_VERSION_CONFLICT,MESSAGE_INVALID,STORE_UNAVAILABLE,TASK_REPOSITORY_CONFLICT,SUPERVISOR_IMPACT_INVALID,SUPERVISOR_IMPACT_NODE_NOT_FOUND}_MESSAGE を再 export する。これらは状態更新・保存を行わず、Rust の当該経路は Failure::Rejected を使用するため、旧エラー分類の一対一対応は未確認。
- 既存試験のソース確認: 81a55d6 runner_workflow_impact_review.rs:222–247: 既存 Rust unit test は Node 順序違いを受け入れ、重複 Node、Edge、別 Project を拒否する assertion を含む。テストは実行していない。旧試験の個別入力・assertion は指定読取範囲外のため直接確認していない。

## Findings

- 報告（未検証）: 観測: Rust 通常入口は runner_workflow_explore_continuation.rs:287 から accept_review に到達し、発行済み command、receipt、evidence、現在の実行状態を検査する。旧独立 ingress と同じ入力境界ではない。
- 報告（未検証）: 観測: 旧 Workflow の保存先は MapChangeSet、Rust の保存先は public.map_change_sets と public.evidence で、後者は task_impacts も更新する。旧呼出元による後続の全 DB 更新との完全な比較は未完了。
- 報告（未検証）: 未確認: 指定範囲外の旧呼出元、正式要件、既存の統合試験実行結果を確認していないため、独立操作の欠落が製品要件違反か、正常系と失敗時のレスポンス・保存状態が完全に一致するかは判断できない。
- 報告（未検証）: 実測: なし。Git の固定版ソースと指定 parity 資料を読み取った。Git は一時キャッシュ作成を拒否する警告を出したが、参照した固定版の読み取りは成功した。

## Follow-up

- 完全な判定には、旧独立 ingress の製品呼出元と Rust の対応入口、正式要件、および既存統合試験を含む読取・実行範囲が必要。
