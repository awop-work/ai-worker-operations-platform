# test-audit-control-plane-batch-031 実行Summary

- Task: test-audit-control-plane-batch-031
- Worker: slot-1
- Attempt: d83b1ea9-1901-4b34-a8f7-48d914675c69
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:42:18.027Z

## 実行結果

静的監査: 29宣言・登録29ケース。主分類 A=24、D=4、U=1、B=C=E=F=0。生成登録なし。DはCI実行条件の分類であり、4件とも実DB境界の検出価値は別途ある。テスト実行なし。基準commit 926772ffe2e8b13644de942190671860012db6c7 は提示情報であり、実HEADとの差分は確認していない。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象全体、CI workflow・package scripts・test discovery・関連要件とTicketを確認。テストや実DBは実行していない。

## Findings

- 報告（未検証）: 実行経路: tsconfig.control-plane-tests.json:158 は対象をコンパイル対象に含め、package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-54,71-123 は通常チェックで生成済みテストを探索する。.github/workflows/ci.yml:33-39 は RUN_DATABASE_INTEGRATION=0 を指定するため、対象ファイルの非DB 25件は通常チェックで登録・実行される一方、実DB 4件は tests/integration/awop-08-04-baseline-draft-persistence.test.ts:48-84 の条件でskipされる。CIワークフロー・登録済みDB gate actionに当該ファイルの指定は見当たらず、PRおよびworkflow_dispatchのいずれも実DB 4件を有効にする経路は確認できない。ローカルでは専用URLと明示opt-inにより実行可能であり、テストが一般に到達不能という意味ではない。
- 報告（未検証）: 要求根拠: requirements/08-maps.md:140-146,219 はDraft分離・権限・監査・環境metadata除外を定める。implementation-tasks/08-maps/tickets/AWOP-08-04-R11-pr78-multi-repository-version.md:32-41,50-60 は実PostgreSQL A→B→Aを要求し、AWOP-08-04-R23-pr78-unreadable-file-node.md:31-36,46-58 は読取不能ノードと不確実性、confirm・rollbackを要求する。
- 報告（未検証）: 以下の行番号はいずれも tests/integration/awop-08-04-baseline-draft-persistence.test.ts。各行は1宣言・1登録ケースであり、本文内ループは別の登録ケースではない。
- 報告（未検証）: 1581 A — initial-analysis binding requires an existing EXPLORE Task relationship: Task不存在・IMPLEMENT・TaskRepository不存在・別Taskを個別拒否し既存binding数を維持。入力ループ3件＋別Task1件。
- 報告（未検証）: 1636 A — an expired ACTIVE binding cannot claim a new Draft: TTL境界でstate conflict、binding未claim・Draft/history/auditなし。
- 報告（未検証）: 1656 A — a CLAIMED binding keeps its Draft lifecycle available after expiry: expiry後もedit→submit→confirmが可能で、Map・Evidence・履歴・Auditを検査。
- 報告（未検証）: 1717 A — Draft binding, lifecycle Audit, and confirm atomically publish the Baseline Map: create/edit/submit/confirmの成功経路でbinding、version、node/edge、evidence、history、auditおよびDraftのPROPOSED状態を検査。mock transactionのため実DB原子性そのものの証明ではない。
- 報告（未検証）: 1823 A — confirm preserves an unreadable File Node, its Edge, and uncertainty provenance: unreadable fileのmetadata、親edge、unconfirmedItems、evidence summary、historyを検査。R23の明示受入に対応。
- 報告（未検証）: 1919 A — unreadable File Node projection rolls back without losing the Draft uncertainty: edge挿入失敗時にSUBMITTED Draftの不確実性を保持しprojectionなし。2576と失敗注入は同じだが、異なる入力と保持すべき内容を検査。
- 報告（未検証）: 1963 A — confirm reuses canonical MapNodes while appending a new version snapshot: 2度のconfirmで旧version superseded、新snapshot、canonical node再利用を検査。
- 報告（未検証）: 2068 A — confirm advances one Project-global version and carries forward other Repository snapshots: A→B→A→Bでroot version、repository間identity分離、node/edge引継ぎ、旧version supersededを検査。
- 報告（未検証）: 2373 A — malformed, cross-Project, cross-Version, and legacy content has no Draft side effects: legacy形状、未知field、参照欠落、異Project、古いversionを拒否し永続化・監査副作用なし。
- 報告（未検証）: 2488 A — INITIAL Draft metadata and structure remain immutable across lifecycle inputs: create時のcommit不一致、edit時のcount・analyzer・部分nodes・部分edges・部分scope、submit/confirm時の構造変更拒否と状態維持。5入力は本文内ループ。
- 報告（未検証）: 2576 A — Map projection failure rolls back Draft, history, MapVersion, nodes, and edges: edge挿入失敗時のdraft/history/map/evidence/auditを検査。1919は通常入力でのhistoryとauditまで同等に検査していないため完全重複とは判断しない。
- 報告（未検証）: 2611 A — Evidence insert failure rolls back the confirmed Draft and Map transaction: evidence挿入失敗時のDraft・root・projection・history・auditのrollback。
- 報告（未検証）: 2647 A — confirm rejects a Draft whose Repository commit advanced after submit: commit更新後version conflict、DraftとMap/history/auditを維持。
- 報告（未検証）: 2681 A — confirm rejects a Draft whose current Map Version advanced after submit: MapRoot/current version更新後version conflict、current versionとDraftを維持。
- 報告（未検証）: 2740 A — only the saved analyst can edit or submit a Draft: 別analystのeditを拒否しversion/history/audit不変。名前と異なりsubmitはこのケースでは直接検査しない。
- 報告（未検証）: 2764 A — invalid stored Draft data fails closed before mutation: version=-1、status=INVALIDの2入力に対しread unavailableとsubmit invariant violation、履歴・audit不変。
- 報告（未検証）: 2804 A — invalid returned history rolls back creation, submission, and confirmation: create/submit/confirm × draftVersion=-1、action=INVALID、beforeStatus=INVALID、afterStatus=INVALIDの12組でinvariant violationと全state rollbackを検査。いずれも1登録ケース内。
- 報告（未検証）: 2832 A — invalid stored history remains unavailable on reads: 保存済みhistoryの負versionをhistory readでunavailableとして拒否。
- 報告（未検証）: 2844 A — Audit append failure rolls back Draft, history, and Baseline Map changes: confirm中のaudit失敗でDraft・履歴・Map・Evidenceをrollback。
- 報告（未検証）: 2880 A — Audit exceptions with Prisma conflict codes remain unavailable and roll back: P2002を持つplain object、P2034を持つError、P2002 Prisma errorの3入力でunavailable分類とrollback。
- 報告（未検証）: 2906 U — Draft identifier factory exceptions cannot impersonate database conflicts: idFactoryがP2002/P2034のPrisma例外を投げた際unavailableと副作用なしを検査。防御的エラー分類の価値はあるが、実運用での発生可能性と独自の契約上の必要性は未確定。
- 報告（未検証）: 2926 A — missing Audit port fails closed before a Draft can commit: audit portなしでunavailable、Draft/historyが生成されない。
- 報告（未検証）: 2939 A — a Draft keeps the Repository A snapshot after a newer active Repository B appears: より新しいBがあってもbindingされたAとcommitを返却・保存。R11のbinding選択境界。
- 報告（未検証）: 2960 A — a missing or analyst-mismatched binding fails before Draft side effects: binding不存在・別analystを拒否しDraft/history/auditなし。前者のassertionはfailure codeの存在のみで厳密なコードを検査しない。
- 報告（未検証）: 2985 D、価値面A — real PostgreSQL Draft binding remains on Repository A after newer Repository B registration: 実DBで新しいB登録後もA/commit/bindingが返却・保存される。2939は同じ選択ルールのmock代替だが、実DBへの保存保証は代替しない。
- 報告（未検証）: 3066 D、価値面A — real PostgreSQL rejects stale binding and atomically confirms the Baseline Map: 実DBでcommit stale拒否、audit失敗rollback、正常confirmとMap/evidence/history/audit、再confirmでcanonical node再利用を検査。2647・2844・1717・1963のmock検査とはDB境界が異なる。
- 報告（未検証）: 3366 D、価値面A — real PostgreSQL advances one global version across Repository A to B to A: 実DBのglobal version・node/edge carry-forward・証拠整合、intake read、証拠引継ぎの冪等性と削除後repair probeを検査。R11は実DBを明示要求、2068のmockだけではDB保証を代替できない。
- 報告（未検証）: 3791 A — legacy environment metadata is removed by server-owned edits without weakening normal structure protection: 編集後の除外、履歴のbefore保持・after除外、通常nodeの不正削除拒否を検査。requirements/08-maps.md:219に対応。
- 報告（未検証）: 3824 D、価値面A — real PostgreSQL removes legacy environment metadata and confirms only included nodes: 実DBの編集履歴before/afterとsubmit/confirm後の公開nodeから除外を検査。3791はmockで公開済みDB nodeまで検査しない。
- 報告（未検証）: 提案: Dの4件を削除候補と扱わず、必須の実DB保証、とくにR11のA→B→Aが適切なCI gateに入るかを調整する。B/Eは境界・入力・結果・障害の一致と実DB保証維持を証明できず採用していない。UのidFactory例外は発生条件・契約を追加確認する。

## Follow-up

- 必要なら、基準commitと実HEADの一致、およびCI外の実行実績を別途確認する。
- 2906のidFactory例外分類が明示契約または現実的障害モデルに含まれるか確認する。
