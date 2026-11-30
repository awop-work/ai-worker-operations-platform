# test-audit-control-plane-batch-010 実行Summary

- Task: test-audit-control-plane-batch-010
- Worker: slot-1
- Attempt: 83e3484f-6cc6-4872-b8ab-b3cdd846fcb1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:57:15.495Z

## 実行結果

静的調査の結果、対象は20個の登録宣言、条件を満たした場合の実行時20ケース。主分類はA 9、D 11、B/C/E/F/U 0。Dのうち10ケースには重要な検出価値もあり、CI実行状態とテスト価値は重複する。テスト実行や外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象6ファイル、package.json、tsconfig、CI workflow/actions、compiled test discovery、関連仕様・代替候補: 完了。実テスト・ビルド・外部接続は依頼の制約により未実施。

## Findings

- 報告（未検証）: 数え方: 6ファイルの実際のtest登録を確認。03-04のintegrationTestラッパーは6回呼び出され、それぞれ1ケースを登録する。登録を生成するループ・データ駆動パラメータはない。fixture作成ループや1テスト内の複数入力・並列操作は別ケースに数えない。
- 報告（未検証）: CI: package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:71-125、scripts/quality/database-gate-test-paths.ts:4-9,109-154、.github/workflows/ci.yml:18-45,158-199。通常checkはRUN_DATABASE_INTEGRATION=0でdatabase gate登録を除外。03-03の7件と03-05の3件は.github/actions/run-foundation-database-gates/action.yml:37-54からworkflow_dispatch時のfoundation gateで実行対象となるが、PRのcritical gateには含まれない。gateはRUN_DATABASE_INTEGRATION=1を設定する（.github/actions/run-database-gate/action.yml:31-35）。CI成功実績の確認ではなく設定の静的判定。
- 報告（未検証）: 03-02の4件は、tsconfig.control-plane-tests.json:38-161、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-37に対象ファイルの登録がなく、リポジトリ内に当該テストファイル名の参照も見つからないため、現行CIのcompiled testに含まれないと判定。直接手動実行の可能性までは否定しない。
- 報告（未検証）: tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:106 — D（価値A）: authorization snapshotからtyped commandを発行し、DRAFT Result受理とdraft ingressへの引渡しを検査。senderとingressはmockであり、実RunnerやDBの保証ではない。
- 報告（未検証）: tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:128 — D（価値A）: revoked bindingでWAITING、理由・必要操作・runner IDを確認し送信なしを検査。
- 報告（未検証）: tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:132 — D（価値A）: 発行後のRunner失効とbinding失効を順に拒否し、保存なし、復旧後に受理されることを検査。2入力は1ケース。
- 報告（未検証）: tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts:170 — D（価値A）: restore generation更新後のResultと再送をstale拒否。generation読取回数・送信数のmock詳細も併せて検査。
- 報告（未検証）: tests/integration/awop-03-03-D0-clarifying-state-guard.test.ts:149 — A: 実DBでOPEN質問がDraft遷移を阻止し、resolve後に遷移できることと未解決件数を検査。
- 報告（未検証）: tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:272 — A: supervisor Resultから実DBにDraftを保存しRequestをCONTRACT_DRAFT/version 2に進める複合フロー。成功時の両方を検査するが、このケース単独では途中失敗時のrollbackを証明しない。
- 報告（未検証）: tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:362 — A: OPEN質問があるDraft Resultはstaleとして拒否され、Draftが作成されず質問が残る。
- 報告（未検証）: tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:413 — A: 非CLARIFYINGとstale Request versionの2条件についてDraft Result拒否とDBにDraftがないことを同一ケースで検査。
- 報告（未検証）: tests/integration/awop-03-03-R2-clarifying-ingress-serialization.test.ts:280 — A: Clarifying Resultを質問としてDB保存し、古いversionでDraft保存を拒否、質問解決後にDraftを保存するフロー。blocked側はversion conflictも含むため、OPEN質問単独の拒否はD1:362を参照。
- 報告（未検証）: tests/integration/awop-03-03-R2-clarifying-ingress-serialization.test.ts:372 — A: 非CLARIFYINGと古いRequest versionのClarifying Resultを拒否し未解決質問が増えないことを検査。2条件は1ケース。
- 報告（未検証）: tests/integration/awop-03-03-R2-clarifying-ingress-serialization.test.ts:446 — A: 実DBで質問受入とDraft保存を並行実行し勝者が1つだけであること、勝者に対応する状態・質問・Draftの整合を検査。どちらの勝者も許すため各勝者の発生を保証するテストではない。根拠仕様はspecのimplementation-tasks/03-request-contract/tickets/AWOP-03-03-R2-pr7-clarifying-ingress-serialization.md:23-25,46-53。
- 報告（未検証）: 03-04の6件はtsconfig.repository-remaining.json:91でコンパイル対象だが、RUN_DATABASE_INTEGRATION=0の通常checkではtests/integration/awop-03-04-task-contract-scope-evidence.test.ts:13,456-460により全件skip。CI workflowとaction内に当該ファイルのdatabase gate登録は見つからない。手動で有効化した実行は可能。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:463 — D（価値A）: contract作成、保存されたscope・forbiddenScope・evidence・repository associationの読戻しと他Project読取拒否。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:529 — D（価値A）: Requestと異なるrequesterを拒否し、エラーからIDを秘匿、root/versionが保存されないことを検査。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:560 — D（価値A）: 別ProjectのRepository参照拒否、エラーのID非露出、root/version非作成を検査。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:591 — D（価値A）: 別Project Evidence拒否、エラーのID非露出、version非作成を検査。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:616 — D（価値未確定）: allowed/forbidden scope同一pathを拒否し、sanitized errorとversion非作成を検査。tests/unit/task-contract-schema.test.ts:111-132はvalidator境界で同じscope conflictを検知するが、repository境界のエラー変換・DB副作用なしは同一ではなく、B/Eの根拠には不十分。
- 報告（未検証）: tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:645 — D（価値未確定）: unrelatedChangesフィールドを拒否し、sanitized errorとversion非作成を検査。tests/unit/task-contract-schema.test.ts:210-220は不正フィールドとwildcardを同時に入れるため、同じ入力とrepositoryの副作用を検出する代替とは断定できない。
- 報告（未検証）: tests/integration/awop-03-05-d0-contract-version-store.test.ts:310 — D: DB opt-in時、無効設定はbefore hook:211-215で先に失敗し、有効設定ではdatabaseConfigurationValidは必ずtrue。テスト本体のassertは有意な設定不良を独立して検出できない。workflow_dispatch gateでは登録されることと、このassertの冗長性は別の事実。
- 報告（未検証）: tests/integration/awop-03-05-d0-contract-version-store.test.ts:318 — A: 実DBでversion番号、content digest、latest pending、先行版不変、update/delete拒否、承認後pendingなし、外側transaction失敗によるroot/version rollbackを検査。複数保証を1ケースに含む。
- 報告（未検証）: tests/integration/awop-03-05-d0-contract-version-store.test.ts:423 — A: 2件の並行appendでversion 2・3、元versionの内容保持、合計3件を実DBで検査。配列concurrent-a/concurrent-bは1ケース内の並行操作であり、2テスト登録ではない。
- 報告（未検証）: 仕様背景: specのrequirements/03-request-contract.md:86,187-191はEvidenceのProject境界と承認版の不変・新version作成を要求する。Aは対象保証の重要性と観測境界に基づく判定であり、全テスト群に対する重複不存在の証明ではない。B/E/Fは具体的な同一境界の代替・十分な実境界保持・互換性および動的参照の証拠が不足するため使用していない。
- 報告（未検証）: 基準コミット926772ffe2e8b13644de942190671860012db6c7は依頼側の提示値。現HEADのコミットIDと作業ツリー差分は独立に確認できていないため、基準一致や後続変更の不存在は断定しない。

## Follow-up

- 現在のHEADと対象ファイルの差分を基準コミットに照合し、必要に応じて判定を再確認する。
- 03-02のCI未登録と03-04のCI skipについて、維持すべき保証を確認した上で実行経路を修復するか、同一境界の代替を特定する。
