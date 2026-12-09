# review-retained-map-draft 実行Summary

- Task: review-retained-map-draft
- Worker: slot-1
- Attempt: e3351e67-8402-4a28-b284-c5a96dc80d40
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T15:41:10.043Z

## 実行結果

旧 Supervisor 付き保存草案では、Rust の表示と増分適用で草案本体の抽出方法が異なる。旧形式に合わせて保存データから草案フィールドを射影し、その本体を厳密に検証する互換境界を提案する。ただし、Protocol schema の定義と実データによる拒否の再現は指定読取範囲外または未実施のため、最初の schema 拒否は条件付きの結論である。

## 変更Path

- なし

## 検証

- git show 26d9455 の対象ファイルと現行 worktree の対象ファイルの読取: 実施。DB、外部サービス、コード、Git 履歴は変更していない。
- テスト実行: 未実施。契約は既存試験成果の読取に限定している。実 DB、配布版および実保存レコードでの再現は未確認。

## Findings

- 報告（未検証）: 観測: 旧 26d9455 の src/control-server/analysis/change-set-draft-ingress-policy.ts は Map Change Set の proposal に通常の Draft を設定し、同 revision の src/control-server/analysis/change-set-draft-ingress.ts は Supervisor 受付時に supervisorImpact を追加する。src/control-server/persistence/map-change-set-draft.ts は保存時に __awopServerMapVersionSnapshot を追加する。したがって対象の保存形状は、Draft 本体のトップレベルフィールドに supervisorImpact とサーバー Version snapshot を併置した proposal である。workflowDraftKind=VERIFIED_IMPACT の別形状は、この互換対象と同一視できない。
- 報告（未検証）: 観測: 旧 26d9455 の src/control-server/persistence/map-change-set-apply-repository.ts は parsePersistedMapChangeSetDraft を使用し、同 revision の src/control-server/persistence/map-change-set-impact-scope.ts は定められた Draft フィールドだけを抽出して厳密な parser に渡す。Supervisor メタデータは適用対象の影響範囲を広げない。
- 報告（未検証）: 観測: 現行 crates/awop-control-plane/src/browser_dashboard_map_approval.rs:57 は同じ map_change_sets.proposal を取得し、同ファイル:136 は Draft フィールドだけを抽出して schema 検証する。一方、crates/awop-control-plane/src/map_incremental_application.rs:96 は同じ proposal を取得し、map_incremental_application_proof.rs:22 は snapshot を照合後、そのキーだけを除いて残り全体を schema 検証する。保存された supervisorImpact は残る。snapshot と現在の Version が一致し、schema がこの追加トップレベルキーを許可しない場合、最初の拒否は scope・Evidence・graph 計画より前の schema 検証である。Version snapshot が不一致なら、その照合が先に拒否する。
- 報告（未検証）: 提案: 保存済み proposal の取込時に、browser_dashboard_map_approval.rs:13 のフィールド群と旧版の MAP_CHANGE_SET_DRAFT_FIELDS に対応する schemaVersion、projectId、repositoryId、taskId、baseMapVersionId、mapKind、applyStatus、analyzerId、analyzerInterfaceVersion、analyzerVersion、analysisMode、baseCommitSha、targetCommitSha、gitTreeSha、analysisScope、nodes、edges、evidence、unsupportedFormats、unconfirmedItems を必須として抽出し、抽出結果を既存 schema で検証する。supervisorImpact は Draft 本体に混ぜず、__awopServerMapVersionSnapshot は削除前に照合する。保存内容の書換えや旧 Supervisor 受付の再実装は必要としない。
- 報告（未検証）: 維持すべき境界: snapshot の projectId、repositoryId、mapVersionId、baseCommitSha、mapKind、status、versionNumber、version と現行 Version の一致、Project・Task・Repository binding、現在の Restore Generation、現在の認可、承認済み Contract の整合、未承認 Human Gate の拒否を緩めない。Draft 本体も INCREMENTAL、CHANGED_PATHS、PROPOSED と ID・Commit の一致を要する。認可・Contract の例は crates/awop-control-plane/src/browser_finalizer_read.rs:172 と browser_finalizer_start.rs:154、Version と Gate は map_incremental_application.rs:96 と map_incremental_application_proof.rs:22 にある。
- 報告（未検証）: 維持すべき影響範囲: map_incremental_application_proof.rs の draft_scope と read は保存 Draft の nodes、RENAME の previousPath、および node が空のときの非 ADD edge endpoint から範囲を決め、対象 Impact、検証済み snapshot、Remote integration、分析結果を照合する。Supervisor メタデータを使って範囲や承認を生成しない。整合性不一致の例外は既存の該当理由を持つ承認に限る。
- 報告（未検証）: 後続の未解決事項: crates/awop-control-plane/src/map_incremental_graph.rs:37 は Repository 内の canonical node 全件を DIRECTORY または FILE に変換し、map_incremental_snapshot.rs:107 は各 identity も検証する。履歴を含む他種 node が存在すると射影修正後にも拒否し得るが、配布版記録の24件との同一性や、互換修正が必要な具体的データ形状は実レコードなしでは確定できない。
- 報告（未検証）: 最小の既存試験入口: crates/awop-control-plane/src/map_incremental_application.rs:152 の専用 PostgreSQL fixture は proof、graph 計画、原子的 publish と拒否時 rollback を通すが、明示的に ignored である。既存の proposal fixture に supervisorImpact を追加し、表示側と同じ本体が検証され、全証拠が揃う場合に適用されることを確認する。拒否例は必須フィールド欠落・不正本体、snapshot 不一致、失効した認可または Contract 承認、範囲外・存在しない Node、未承認 Gate、Evidence または Remote integration 不一致、stale Version とし、拒否時に Map・Task・Audit が変更されないことを確認する。graph 単体は map_incremental_snapshot.rs:436 以降の既存試験入口で確認できる。

## Follow-up

- 指定範囲では Protocol schema の追加プロパティ制約を確認できなかった。schema の読取権限または schema 検証済みの既存試験成果が必要。
- 後続 graph 拒否の必要な互換範囲を確定するには、秘密情報を含まない同一保存データと対応する Version node の形状、またはその既存試験成果が必要。
