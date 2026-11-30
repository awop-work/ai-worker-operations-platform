# test-audit-control-plane-batch-101 実行Summary

- Task: test-audit-control-plane-batch-101
- Worker: slot-1
- Attempt: 965add88-9441-469d-a99e-646db2fcee13
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:16:13.019Z

## 実行結果

静的調査。4ファイルのtest宣言15件・登録実行ケース15件を確認。主分類はA=12、U=3、B=C=D=E=F=0。ループは登録を増やさず、同一テスト内の反復assertion。CI実行経路は静的に確認したが、実際の実行・成功と現在HEADのbaseline一致は未確認。Aは重要な検出価値を示す暫定判断であり、他の全テストとの一意性を網羅的に証明したものではないためpartial。

## 変更Path

- なし

## 検証

- 静的閲覧のみ（テスト実行なし）: 15 test declarations / 15 registered runtime cases。ループ内パラメータは別ケース登録ではない。実行結果やCI成功は未検証。

## Findings

- 報告（未検証）: 実行状態と価値は別軸。tsconfig.control-plane-tests.json:69で4ファイルが対象、package.json:43-45,51-53のbuild/checkからscripts/quality/run-compiled-tests.ts:44-60,71-125がcompiled testを発見・実行。scripts/quality/database-gate-test-paths.ts:126-153の除外はintegrationパスに限定され、同名integrationを対象とする.github/actions/run-product-database-gates/action.yml:15-21はunitファイルを除外しない。.github/workflows/ci.yml:18-39はPRと手動実行のregular checkでRUN_DATABASE_INTEGRATION=0。対象にskipや条件付きtest登録は見当たらないが、CI実績は確認していない。
- 報告（未検証）: tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:82 A — 実Volumeへの暗号化body書込み、平文非露出、再生成後の復号と削除を一つのtestで確認。永続化・再起動復旧境界。requirements/13-decisions.md:95-99参照。
- 報告（未検証）: tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:115 A — 不正設定、欠損body、破損body、アクセス不能なread/delete/put、rename失敗を扱い、固定エラーと内部詳細の非露出、失敗時の一時ファイル後始末を検査。
- 報告（未検証）: tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:170 U — Artifact暗号鍵設定欠落時にproduction owner生成が汎用設定エラーを返すことを検査。他の設定不備でも同じprefixで通り得るため対象原因の検出独立性と重複を未確認。
- 報告（未検証）: tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:203 U — ArtifactとBackupに同一鍵を与えproduction設定エラーを検査。汎用prefixだけのassertionであり、当該検証に到達しているか静的証拠だけでは未確定。
- 報告（未検証）: tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:234 U — 3つのsymlink経由volume位置をそれぞれ設定エラーとする。generic prefixのため別の設定エラーによる偽陽性を排除できない。反復パラメータはcredentialsそのものへのalias、credentials配下へのalias経由nested volume、credentialsを含む親へのalias。3反復だが1登録。
- 報告（未検証）: tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts:47 A — 別instrumentation moduleから同一process owner共有、再設定拒否、start/stopと実registration routeの401/409/503応答を確認。process property descriptorとglobalThis不使用のassertionは実装詳細だが、同一testにはruntime wiringと公開応答も含まれる。内部反復は偽装code 2種（RUNNER_REGISTRATION_PAIRING_REJECTED、RUNNER_REGISTRATION_REAUTHENTICATION_REQUIRED）および失敗値2種（通常Error、getterがthrowするProxy）。いずれも追加test登録ではない。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-input-predicate.test.ts:235 A — 正常入力のeligible/userId/runnerId/versionと結果freezeを検査。正常受領判定の基準ケース。implementation-tasks/06-task-assignment/tickets/AWOP-06-01-C0-eligibility-input-predicate.md:19-34。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-input-predicate.test.ts:247 A — 21変異それぞれがeligible=false、userId/runnerId=null、入力version維持になることを検査。パラメータ: explicit assignee、Viewer role despite enabled permission、membership、permission、task state、dependency、task group、conflict decision、map version、queue head、runner owner、runner availability、repository binding、adapter、execution limit、execution slot、execution limit is full before physical capacity、physical capacity exceeds execution limit、invalid execution slot count、runner session、stale input version。21反復は1登録。reasons側との一部重複があっても判定結果全体を確認している。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-input-predicate.test.ts:260 A — 同じ入力に対する決定性と入力非変更を直接検査。C0 ticket:21,30-34の純粋性・決定性に対応。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:240 A — 正常時にpredicate結果と空reasonsが一致し、結果とreasonsがfreezeされることを検査。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:250 A — 9条件で不適格、期待reason code、非空reason/releaseCondition、2件以上のresolutionStepsとfreezeを検査。パラメータとcode: unassigned Task/ASSIGNEE_REQUIRED、expired Membership/MEMBERSHIP_INVALID、Viewer with enabled Permission/PERMISSION_DISABLED、disabled Permission/PERMISSION_DISABLED、full Runner slot/EXECUTION_SLOT_UNAVAILABLE、Runner Owner limit reached/EXECUTION_SLOT_UNAVAILABLE、capacity exceeds Runner Owner limit/EXECUTION_SLOT_UNAVAILABLE、Binding mismatch/RUNNER_BINDING_MISMATCH、stale Map Version/STALE_VERSION。9反復は1登録。tests/integration/awop-06-01-eligibility/eligibility.test.ts:263-333,369-407は一部同入力の代替だが、freeze検査がないためtest全体のBとはしない。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:266 A — blocked conflictがCONFIRMED_CONFLICT metadataとCONFLICT_REVIEWERを保持し、入力を変更しないことを検査。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:286 A — 各version値を1増加し、拒否とSTALE_VERSIONの該当fieldのみを検査。15反復パラメータ: membership、permission、task、taskGroup、dependencies、conflictDecision、map、queue、runner、runnerSession、restoreGeneration、binding、adapter、executionLimits、executionSlots。15反復は1登録。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:302 A — Task Group欠落時、null versionなら許可、非nullなら拒否してtaskGroupをstale fieldとして報告。2入力を1登録で検査。
- 報告（未検証）: tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:319 A — mapとexecutionSlotsが同時staleのとき両fieldを順序付きで報告し、同一入力で結果が決定的であることを検査。C1 ticket:21-33の理由契約と決定性に対応。

## Follow-up

- 全テストとの重複・Aの一意性を確定するには、同じ入力境界・結果・故障を検出する代替テストの網羅的照合が必要。
- production設定3件は各検査に到達する根拠と、設定エラーの原因を区別する既存テストを確認すること。
- 現在HEADが指定baseline 926772ffe2e8b13644de942190671860012db6c7と一致するか、許可されたread-only Git手段で確認すること。
