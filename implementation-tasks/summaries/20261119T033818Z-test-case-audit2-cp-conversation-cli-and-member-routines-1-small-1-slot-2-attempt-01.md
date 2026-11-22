# test-case-audit2-cp-conversation-cli-and-member-routines-1-small-1 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-1-small-1
- Worker: slot-2
- Attempt: d7122d9f-d4a3-4162-8c7e-efb3ae630f33
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:38:18.191Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の23宣言を確認した。20件は残す、2件は削除可、1件は未判定。追加Role一覧の移行・互換性要件は、指定された読取範囲の証拠だけでは確定できない。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- read-only inspection: CASE|tests/integration/awop-09-19-c13-requester-private-request-list.test.ts|78|残す|本人・Project別の非公開Request一覧とwithdrawn除外が壊れると他人の会話に関係する情報が漏れる。空一覧だけをHTTPで読むため全条件のHTTP検証ではないが、永続化条件の検証は必要。|tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:208、:253; src/control-server/persistence/request-repository.ts:499; requirements/03-request-contract.md:134
- read-only inspection: CASE|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts|466|残す|管理者が保存済みメンバーとPENDING招待を読む際、対象・表示項目の誤りや招待秘密情報の露出を観測する。|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:477、:511; src/control-server/persistence/membership-repository.ts:594; requirements/02-project-access.md:53
- read-only inspection: CASE|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts|539|残す|Member・Viewerによるメンバー／招待一覧の読取を拒否する。壊れると招待先など管理情報が漏れる。テストは拒否応答を観測し、DBアクセスが発生しなかったこと自体は証明しない。|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:550; requirements/02-project-access.md:73; src/control-server/persistence/membership-repository.ts:594
- read-only inspection: CASE|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts|572|残す|別Project指定の拒否と、権限のあるProjectでの空招待一覧を検証する。スコープ誤りは他Project情報の漏出につながる。|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:583、:598; src/control-server/persistence/membership-repository.ts:594; requirements/02-project-access.md:107
- read-only inspection: CASE|tests/integration/awop-09-19-c5-automation-settings-api.test.ts|356|残す|設定変更時の既定値、永続化、Role・CSRF・Version、Audit失敗時のロールバックを検証する。欠陥は無権限変更や監査のない設定変更を招く。|tests/integration/awop-09-19-c5-automation-settings-api.test.ts:367、:428、:451、:468; src/control-server/persistence/project-settings-update-repository.ts:323; src/app/api/projects/[projectId]/settings/route-implementation.ts:553
- read-only inspection: CASE|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts|29|残す|管理Role変更後の現在権限、旧追加Role操作や他Project拒否を実DBで観測する。降格後も作成できる故障を検出できる。ただし降格前に追加Roleを解除しているため、追加Roleを保持したままの降格時削除は証明しない。|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:108、:173、:187、:191; src/control-server/authorization/project-authorization.ts:473; requirements/02-project-access.md:81
- read-only inspection: CASE|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts|235|残す|既存の可変Permission行が固定Roleと食い違う場合でもBrowser認可が固定行列に従うことを検証する。旧永続データの値をそのまま信頼するとViewerに作成権限が生じ得る。|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:269、:291; src/control-server/authorization/project-authorization.ts:479; requirements/02-project-access.md:81
- read-only inspection: CASE|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts|315|残す|RunnerのProject・Repository bindingを伴う認可、追加Role変更前後の固定Role権限、別Project拒否を検証する。Browser側の29行とは認可経路が異なる。|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:425、:455、:497、:510; requirements/03-request-contract.md:70; requirements/02-project-access.md:87
- read-only inspection: CASE|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts|518|削除可|追加割当なしのAdmin・Member許可とMember→Viewer→Memberでの作成可否は、同ファイル29行の付与前および解除後の降格・再昇格で観測済み。29行を残すことが代替の条件。|tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:108、:187、:191、:210、:547; requirements/02-project-access.md:87
- read-only inspection: CASE|tests/integration/awop-09-21-c10/control-provider-policy.test.ts|426|残す|同一ExecutionのProvider監査の再送、異なる内容の競合、Project分離をDBで検証する。破損すると監査事実の重複・混同が起きる。528行は本番配送経路の観測であり競合・別Project読取を代替しない。|tests/integration/awop-09-21-c10/control-provider-policy.test.ts:447、:470、:478、:512、:528; src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:251
- read-only inspection: CASE|tests/integration/awop-09-21-c10/control-provider-policy.test.ts|528|残す|認証済みRunnerのTask配送からProvider／Adapter監査までの接続と秘密情報を含まない記録を検証する。Repository単体の426行では本番配送の結線欠落を検出できない。|tests/integration/awop-09-21-c10/control-provider-policy.test.ts:548、:609、:648; src/control-server/runner-transport/task-transport.ts:2784、:3466; requirements/12-acceptance-scenarios.md:279
- read-only inspection: CASE|tests/integration/awop-09-21-c12-d2/cli-availability.test.ts|340|残す|Runner報告の再送、失効・旧Session・切断後のUNKNOWN表示と新Session報告を検証する。古いCLI利用可否が表示されると実行判断を誤る。|tests/integration/awop-09-21-c12-d2/cli-availability.test.ts:358、:391、:430、:459; src/control-server/persistence/runner-cli-availability-repository.ts:160; src/control-server/persistence/project-settings-read-repository.ts:834
- read-only inspection: CASE|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts|480|残す|意図不明の結果の保存・再送・同一性競合・Request／Operation読取を検証する。二重保存や別結果の誤採用はRequesterへの確認を誤らせる。|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:497、:505、:517; src/control-server/persistence/specification-intent-review-repository.ts:966; src/control-server/request/request-plan-control.ts:2486
- read-only inspection: CASE|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts|526|残す|仕様変更と独立した競合の両判断および証拠を保存して読み戻す。480行は意図不明だけで、別判断の取り違えを検出しない。|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:533、:546、:553; src/control-server/persistence/specification-intent-review-repository.ts:888; requirements/12-acceptance-scenarios.md:43
- read-only inspection: CASE|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts|564|削除可|テストは正常なDB createの戻り値だけをProxyで別Projectに改変する。確認した製品経路にはこの改変を行う入力や接続はなく、検証対象はテスト専用の不整合。実際のRunner結果のProject・認可・stale拒否は603行で別途観測する。|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:570、:603; src/control-server/persistence/specification-intent-review-repository.ts:888、:966
- read-only inspection: CASE|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts|603|残す|不正Actor、別Project、古いRequest VersionのRunner結果を拒否し、不正なReview行を追加しないことを検証する。受理すると他人の要求や更新済み要求に古い判断が反映される。|tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:610、:625、:640、:663; src/control-server/persistence/specification-intent-review-repository.ts:534、:554
- read-only inspection: CASE|tests/integration/awop-09-21-c14/conversation-delivery.test.ts|532|残す|Web送信後のCLI継続、再起動後のClaim・Result、Owner／Session／世代の境界、承認後のTask作成を検証する。1098行はWeb中心でCLI継続と承認後Task作成を代替しない。|tests/integration/awop-09-21-c14/conversation-delivery.test.ts:590、:616、:756、:843、:884、:932; requirements/03-request-contract.md:70、:96
- read-only inspection: CASE|tests/integration/awop-09-21-c14/conversation-delivery.test.ts|999|残す|Result処理中の実際に起こり得るハンドラー失敗を注入し、FAILED保存後に同じResultを再処理してAPPLIEDになることを検証する。故障すると会話が復旧不能になる。|tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1042、:1052、:1070; src/control-server/request/request-plan-control.ts:2546; requirements/03-request-contract.md:80
- read-only inspection: CASE|tests/integration/awop-09-21-c14/conversation-delivery.test.ts|1098|残す|Web POSTから既定のDB配送、重複排除、回答履歴、Runner停止時および非ACTIVE Membership時の応答を観測する。532行の直接Control呼出しではWeb経路の結線を代替しない。MembershipのLEFTはDB直接設定であり、公開参加者削除操作そのものは検証していない。|tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1144、:1165、:1213、:1285、:1293; src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:188; requirements/02-project-access.md:133
- read-only inspection: CASE|tests/integration/awop-09-21-c14/conversation-delivery.test.ts|1301|残す|SAFE_STOPPED結果の再送と再起動後の履歴表示・待機解除を検証する。正常Resultの532行や1098行では停止理由の永続表示を代替できない。|tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1319、:1333、:1337、:1341; src/control-server/request/request-conversation-history.ts:49; requirements/03-request-contract.md:80
- read-only inspection: CASE|tests/integration/awop-09-21-c15/additional-role-read.test.ts|26|未判定|現行要件は作成・計画見直し用の追加Roleを廃止している一方、実装には追加Role割当の読取経路があり、テストは失効・非ACTIVE・Project分離を観測する。旧データと公開読取APIの移行・廃止条件が不足し、互換性を要するか決められない。LEFTはDB直接設定であり公開参加者削除の観測ではない。|tests/integration/awop-09-21-c15/additional-role-read.test.ts:141、:158、:183、:199; src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:184; requirements/02-project-access.md:83、:87
- read-only inspection: CASE|tests/integration/awop-09-21-c16/plan-route.test.ts|454|残す|承認済みPlanの読取、相談の永続化・冪等再送と古いVersion拒否を検証する。誤りは相談の重複や古い計画への操作につながる。認証・認可はスタブであり実認可経路の証明ではない。|tests/integration/awop-09-21-c16/plan-route.test.ts:522、:549、:563、:606; src/control-server/request/request-plan-control.ts:2066、:2107; requirements/03-request-contract.md:96
- read-only inspection: CASE|tests/integration/awop-09-21-c16/plan-route.test.ts|619|残す|Viewer、非参加者、別Projectに対するPlan／相談の読取・変更境界を実認可とDB件数で検証する。他人の計画の漏出や変更を防ぐ。公開Project削除や参加者削除後の挙動自体はこの宣言では検証しない。|tests/integration/awop-09-21-c16/plan-route.test.ts:628、:692、:721、:750、:799; src/control-server/request/request-plan-control.ts:2017; requirements/03-request-contract.md:96; requirements/02-project-access.md:125

## Findings

- 報告（未検証）: 仕様上、参加者削除後のBrowser／Runner権限失効とProject削除の分離が必要だが、今回の会話・Role一覧テストで直接LEFTに設定する箇所は、公開削除操作からの一連の挙動を証明しない。今回の判定は各指定宣言の削除可否に限る。
- 報告（未検証）: 564行の削除可否は、確認した現行経路にDB createの戻り値だけを別Projectへ書き換える仕組みがないことに基づく。DB障害全般や、他の実際に発生し得るトランザクション失敗の検証が不要という判断ではない。
- 報告（未検証）: テストは隔離DBを準備しておらず実行していない。判定は固定コミットの静的な証拠に基づく。

## Follow-up

- 追加Role割当一覧の旧永続データと公開APIについて、正式な移行・廃止条件を確認し、26行の判定を確定する。
