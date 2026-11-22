# test-audit-control-plane-batch-185 実行Summary

- Task: test-audit-control-plane-batch-185
- Worker: slot-1
- Attempt: 9a77f60e-284d-4773-804a-17f7d5e6da00
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:41:58.153Z

## 実行結果

静的監査: 2ファイルに各7件、計14件のtest宣言。ループ内の入力反復はいずれも別testを登録しないため、直接実行時の登録数も14件。暫定主分類はA 7、D 7、B/C/E/F/U 0。DはCI実行状態であり、検出価値との重複を下記に明記する。対象HEADは指定baselineと一致。テストは実行していない。Aの唯一性および外部Protocolの動的フィールド一覧は読取範囲内では完全に証明できず、分類は暫定。

## 変更Path

- なし

## 検証

- 静的読取: package.json、CI workflow、3 test build tsconfig、compiled test runner、対象テストおよび関連実装・正式Ticket: 実施。テスト実行・外部接続・ファイル変更なし。
- 静的読取: .git/HEAD および refs/heads/develop: 926772ffe2e8b13644de942190671860012db6c7、指定baselineと一致。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:18-39のcheckはpackage.json:51-53のcheckを実行し、3つのコンパイル先からscripts/quality/run-compiled-tests.ts:44-60,71-125が.test.jsを収集する。task-contract-schemaはtsconfig.repository-remaining.json:90で明示的に含まれる。version-guard.test.tsは3つのテストビルド設定に含まれず、対象への静的importも見つからないため、通常CIの新規ビルドでは出力・実行されない。既存dist残存物がある環境の実行結果は未確認。
- 報告（未検証）: 根拠: spec側implementation-tasks/03-request-contract/tickets/AWOP-03-04-D0-task-contract-schema.md:11-14,24-32,40-50は必須項目、範囲矛盾、項目別エラーを要求する。requirements/07-conflict-and-gates.md:196-202は許可範囲および範囲変更の承認を重視する。対象は@awop/protocol/runner-apiの公開境界で、Protocol自体は指定読取範囲外。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:55 A — 有効な全フィールドの値保持、契約と配列・入れ子のfreeze、create/parse/isの公開入口を検査。複数の性質を1ケースで検出。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:70 A — TASK_CONTRACT_FIELDSの各項目を削除しMISSING_FIELDと当該fieldを検査。ループは1ケース内の反復。動的配列は外部Protocolからのimportなので実際の要素一覧・個数は読取範囲では確定不能。fixture上の候補はgoal、acceptanceCriteria、projectId、repositoryIds、scope、forbiddenScope、constraints、nonGoals、validationRequirements、knownRisks、humanGateConditions、evidenceRefsだが配列と同一とは未確認。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:82 A — 9入力を反復: goal空文字、acceptanceCriteria空配列／空文字要素、projectId空文字、repositoryIds空配列、scope空配列／空白path／末尾スラッシュpath、validationRequirements空配列。各INVALID_FIELDとfieldを確認し、knownRisks/humanGateConditions/evidenceRefsの空配列は許可する。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:111 A — 同一repositoryの許可・禁止scopeの一致、許可親／禁止子、許可子／禁止親の3入力でSCOPE_CONFLICTを確認し、別pathは許可する。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:146 A — repositoryIds空、scopeのrepositoryId欠落・未宣言、forbiddenScopeの未宣言を拒否し、複数repositoryと異なるrepositoryの同一pathを許可。空repositoryIdsの枝は同ファイル:82と重複するが、残りを理由にケース全体はA。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:210 A — unrelatedChangesを伴うscope '*' とscope '/'を拒否し、無関係なフィールドや広すぎるパスから許可範囲を推測しないことを検出。前者はエラーコードのみ、後者はscopeも検査。
- 報告（未検証）: tests/unit/task-contract-schema.test.ts:235 A — 14入力: acceptanceCriteria非配列、repositoryIds数値要素、scope余分なnested field、constraintsオブジェクト、validationRequirementsのnull／文字列／target欠落／未知kind／余分なcommand／空target／重複、knownRisks undefined、humanGateConditions重複、evidenceRefs重複。さらに未知top-level fieldを拒否。すべて1登録内の反復・追加assertion。
- 報告（未検証）: tests/unit/version-guard.test.ts:17 D — CI対象ビルドに含まれない。価値はU: QueueRepositoryAdmissionError、ExploreResultAcceptanceError、ValidationResultAcceptanceErrorの3種についてprototype・name・stack・固有property、正規判定、コピー／Proxy／別モジュール発行の拒否、prototype変更後の所有者判定を同一ケースで検査。ブランド境界と実装形状が混在し、必要性・同等代替は未確定。
- 報告（未検証）: tests/unit/version-guard.test.ts:105 D — CI対象ビルドに含まれない。価値はA候補: 同じexpectedVersionの2更新で1成功1拒否、versionが1、2回ともversion 0を条件に送ることを確認。ただし同期インメモリexecutorなので実DBの競合原子性は証明しない。
- 報告（未検証）: tests/unit/version-guard.test.ts:132 D — CI対象ビルドに含まれない。価値はA候補: stale=0、future=2、missing IDの3入力が同一VERSION_CONFLICT、状態不変、返却内容にprojectを含まないことを検査。src/control-server/persistence/version-guard.ts:1-5,85-92は競合の区別を隠す契約を明記。
- 報告（未検証）: tests/unit/version-guard.test.ts:165 D — CI対象ビルドに含まれない。価値はU: 成功時のupdated結果、version増分、timestamp、nameを確認。:105と成功時のincrement検査は部分重複するが同一の入力・観測結果全体を代替する証拠はない。
- 報告（未検証）: tests/unit/version-guard.test.ts:186 D — CI対象ビルドに含まれない。価値はA候補: 呼び出し側のdata.version指定と空whereをTypeErrorで拒否しexecutor未実行を確認。名前にはupdatedAtもあるが、その不正入力自体は検査しない。
- 報告（未検証）: tests/unit/version-guard.test.ts:208 D — CI対象ビルドに含まれない。価値はA候補: affected count 2と3それぞれで例外、メッセージ、cause非存在を検査し複数行更新をfail closedとする。反復は2登録ではなく1ケース。
- 報告（未検証）: tests/unit/version-guard.test.ts:227 D — CI対象ビルドに含まれない。価値はU: 所有者発行queue failureのcode取得と、同一codeを付けた外部Errorの拒否を検査。:17は別のAdmissionError識別子なので同一境界の代替とは断定できない。
- 報告（未検証）: version-guardに関するDは実行条件に基づく分類で、テストの価値がないという意味ではない。tests/integration/awop-01-04-version-guard.test.ts:187-205は実DB adapter経由で同guardを使うが、各unit入力・結果・faultすべての代替との確認はできていないためBとはしない。Eは実境界の重複、Fは互換性・動的参照を含む廃止の証明がなく付与しない。

## Follow-up

- TASK_CONTRACT_FIELDSの実際の全要素・値と、対象の公開契約について別repository側の同等テストの有無を、許可された範囲で確認すること。
- CIのクリーンなbuild出力とtest discoveryの実測、および必要ならversion-guard.test.tsのCI inclusionを検討すること。現時点のDは静的なbuild設定からの判定。
