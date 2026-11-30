# test-case-audit2-cp-immediate-deletion-01 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-01
- Worker: slot-1
- Attempt: 6f8e4606-e363-4390-a73b-ece864aa8088
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:18:27.844Z

## 実行結果

固定コミットを確認し、指定された29宣言のうち3件を「残す」と判定した。残る26件は、実装経路または同等の固定代替と実行入口の照合が不足しているため未判定とした。未判定は削除の承認を意味しない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADが指定コミットと一致し、コミットが存在することを確認。
- CASE|tests/baseline-analysis-api/production-dependencies.test.ts|67|残す|repositoryとlifecycleの双方が有効なときrepositoryを選ぶ観測がある。優先順位が逆転すると本番構成が別の依存を選ぶ。55行は非nullだけを確認する|tests/baseline-analysis-api/production-dependencies.test.ts:24,63,74,77; src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:778,806; src/auth/server-bootstrap.ts:1969: 静的確認
- CASE|tests/baseline-analysis-api/route.test.ts|564|未判定|成功・不正結果のHTTP状態とdescriptor読取を確認したが、各入力について固定代替と実応答の故障影響を照合できていない|tests/baseline-analysis-api/route.test.ts:487,544,564,590; src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:677: 追加調査が必要
- CASE|tests/baseline-analysis-api/route.test.ts|615|未判定|DENIEDとUNKNOWNの応答、および例外を投げる配列を使う拒否を確認したが、現実的入力に対する代替観測を照合できていない|tests/baseline-analysis-api/route.test.ts:615,617,627,637,885: 追加調査が必要
- CASE|tests/baseline-analysis-api/taskless-correlation.test.ts|300|未判定|実行回数はテスト内Setで数えておりRunner本体の二重実行防止は検査しない。同一Bindingの有効な代替と通常実行条件の照合が不足|tests/baseline-analysis-api/taskless-correlation.test.ts:302,305,316,325; tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:291,307,319: 追加調査が必要
- CASE|tests/integration/awop-01-04-version-guard.test.ts|320|未判定|古い版・未来版・不存在の拒否後に名前、版、更新日時を照会する。Request代替は古い版と状態・版を確認するが、共通ガードの利用と他の固定代替を十分照合していない|tests/integration/awop-01-04-version-guard.test.ts:212,338,346,354,371; tests/integration/awop-03-01-request-persistence.test.ts:226; src/control-server/persistence/version-guard.ts:94: 追加調査が必要
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|189|残す|Repository未指定でProjectを作った後、対象ProjectのRepositoryが0件であることを実DBで確認する。比較した本番作成テストはProject等を照会するがRepositoryを照会しないため、不要な登録を検出できない|tests/integration/awop-02-02-project-transaction.test.ts:203,205,210,217; tests/integration/awop-02-10-project-creation-production.test.ts:123; .github/workflows/ci.yml:85: 静的確認
- CASE|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts|81|残す|廃止された権限PATCH後もVIEWER/TASK_VIEWのenabledとversionが変わらないことを実DBで確認する。近接テストは別権限への400と監査Portを確認し、当該行の不変を確認しない|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:97,107,111,120; tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:163,177; requirements/02-project-access.md:69: 静的確認
- CASE|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts|20|未判定|適用済みMigrationに加え、実DBのinvitesに平文token列がなくhashと期限列があることを照会する。固定代替と実行条件の全照合が不足|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:24,43,52; tests/integration/prisma-table-definitions.test.ts:216: 追加調査が必要
- CASE|tests/integration/awop-02-06-confirmation-code.test.ts|385|未判定|有効化時の設定検査とbeforeの検査を確認したが、この宣言を除いた場合に全DBケースがskipされる単独入口でbeforeが実行されるかを検証できていない|tests/integration/awop-02-06-confirmation-code.test.ts:313,385,395: 追加調査が必要
- CASE|tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts|363|未判定|旧Supervisorでingress欠落時の拒否、再送、Draftなし、Request不変を確認する。現在の入口で同じ観測が必要かと固定代替の照合が不足|tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:363,377,382,397; src/control-server/request/request-intake-result-ingress.ts:94: 追加調査が必要
- CASE|tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts|402|未判定|旧Supervisorで不完全Draft拒否後の修正結果受理を確認する。現在の結果入口における再送条件と代替を照合できていない|tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts:402,414,427,434; src/control-server/request/request-intake-result-ingress.ts:100: 追加調査が必要
- CASE|tests/integration/awop-03-04-task-contract-scope-evidence.test.ts|460|未判定|ここは個別テストではなく複数呼出しを登録するヘルパー内のtest宣言。単純削除は登録を失わせるが、登録先の各観測と代替をまだ評価していない|tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:456,460,463,645: 追加調査が必要
- CASE|tests/integration/awop-03-05-d0-contract-version-store.test.ts|310|未判定|設定検査とbeforeの検査は存在するが、宣言削除後に全DBケースがskipされる単独入口でのbefore実行を確認できていない|tests/integration/awop-03-05-d0-contract-version-store.test.ts:212,310,318: 追加調査が必要
- CASE|tests/integration/awop-03-05-d1-requester-approval.test.ts|490|未判定|設定検査とbeforeの検査は存在するが、宣言削除後に全DBケースがskipされる単独入口でのbefore実行を確認できていない|tests/integration/awop-03-05-d1-requester-approval.test.ts:392,490,498: 追加調査が必要
- CASE|tests/integration/awop-03-07-approved-public-projection.test.ts|190|未判定|設定検査とbeforeの検査は存在するが、宣言削除後に全DBケースがskipされる単独入口でのbefore実行を確認できていない|tests/integration/awop-03-07-approved-public-projection.test.ts:176,190,198: 追加調査が必要
- CASE|tests/integration/awop-03-08-reapproval.test.ts|266|未判定|モックPortへのRequest IDと戻り値を確認する。実DB代替が同じ接続を通るか、通常PRで同等観測があるかを十分確認していない|tests/integration/awop-03-08-reapproval.test.ts:266,274,280,412; src/control-server/request/request-api.ts:763; .github/workflows/ci.yml:33,68: 追加調査が必要
- CASE|tests/integration/awop-04-01-D1-transition-guard-history.test.ts|149|未判定|CANCELINGからCANCELEDへの版増加と履歴IDを確認する。現行Cancelテストの履歴観測と同じ入口かを十分照合していない|tests/integration/awop-04-01-D1-transition-guard-history.test.ts:149,158,169,182; tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:374,433: 追加調査が必要
- CASE|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts|10|未判定|依存WAITINGの解除操作と各Task種別のDONE判定を確認する。既存unitの入力・観測が完全に同じか照合が不足|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts:10,20,46; tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:62,174,194: 追加調査が必要
- CASE|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts|60|未判定|WAITINGからの再開で古い版と異なるExecutionを拒否する。合成入口で同じ2入力を検査する固定代替の確認が不足|tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts:60,81,103; tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:91: 追加調査が必要
- CASE|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts|429|未判定|migration SQLにUPDATEと3語彙を要求する静的検査。実更新試験が変換結果を現行parserまで検査するか確認できていない|tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts:351,429,440; tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:47: 追加調査が必要
- CASE|tests/integration/awop-04-02-D0-active-controller-execution.test.ts|23|未判定|2接続で保持中の境界への二重進入を拒否する。現在の起動経路で同じ排他が使われるか、および固定代替を十分照合できていない|tests/integration/awop-04-02-D0-active-controller-execution.test.ts:23,31,47,55; src/control-server/workflow/active-controller.ts:84; src/control-server/workflow/task-workflow-production-continuation.ts:623: 追加調査が必要
- CASE|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|66|未判定|合成再照合で未完了時の起動0回、完了後1回を確認する。現行起動経路と同等の固定代替の照合が不足|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:66,83,104,109,126; src/control-server/workflow/task-workflow-production-continuation.ts:623: 追加調査が必要
- CASE|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|130|未判定|名前に反してPrismaのtransactionとquery結果はfixtureであり、終端Executionを対象から除く観測を行う。現行経路および固定代替の照合が不足|tests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:130,132,137,150,159; src/control-server/workflow/controller-restart-reconciliation.ts:448: 追加調査が必要
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|74|未判定|DB要求時に設定可能であることを検査する。宣言削除時に他のskipだけで成功終了しないか、同一入口の代替を確認できていない|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:71,74,631: 追加調査が必要
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|80|未判定|Mock Runnerで型付き提案を扱う旧経路を確認したが、現行の受領入口が同じ提案とTask未作成を検査する固定代替を確認していない|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:80,91,100; src/control-server/request/request-production-composition.ts:629; src/control-server/request/request-intake-result-ingress.ts:393: 追加調査が必要
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|461|未判定|実Repositoryを合成storeに接続するテストであり、現行結果入口の複数質問・Draft保存を同条件で検査する代替を確認していない|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:461,467,479,485; src/control-server/request/request-intake-result-ingress.ts:102: 追加調査が必要
- CASE|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts|631|未判定|実DBを使う旧Supervisor ingressの再送試験。現行入口で同一operationの重複保存を検査する固定代替と実行条件を確認していない|tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:631,635; src/control-server/request/request-intake-result-ingress.ts:94,113,117: 追加調査が必要
- CASE|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts|74|未判定|DB要求時に設定可能であることを検査する。宣言削除時に他のskipだけで成功終了しないか、同一入口の代替を確認できていない|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:71,74: 追加調査が必要
- CASE|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts|113|未判定|Claim前後の選択先と不一致Bindingの拒否を合成入力で確認する。現行Request・Task受領経路における同条件の固定代替を確認していない|tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:113,114,125,141; src/control-server/request/supervisor/supervisor-routing.ts:300; src/control-server/request/request-production-composition.ts:629: 追加調査が必要

## Findings

- 報告（未検証）: 判定対象の旧台帳と指定宣言を確認したが、未判定26件については、台帳の移設条件をそのまま現在の削除可否として採用できる証拠が不足している。
- 報告（未検証）: DB操作、テスト実行、外部接続、ファイル変更は行っていない。

## Follow-up

- 未判定26件について、宣言本体の残り、製品の呼出し経路、削除候補以外の固定代替、および同じ実行入口を照合する。設定検査ケースは、全対象がskipされる単独実行時の挙動を検証できる証拠が必要。
