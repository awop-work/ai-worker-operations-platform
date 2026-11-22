# test-case-audit2-cp-conversation-cli-and-member-routines-2-small-1 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-2-small-1
- Worker: slot-1
- Attempt: 16470d7a-0b45-42d5-be82-4d662fef266d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:38:21.546Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、21宣言のうち20件を判定した。1件は公開入力からの到達可能性を確認できず未判定とした。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts|1176|残す|STARTING中の安全停止、重複結果と明示再開を検証する。失敗すると旧Leaseの再利用や再開後のSTART取得不能が起きる。|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1207,1247,1311,1393; requirements/06-task-assignment.md:100: 静的照合
- CASE|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts|1410|残す|Safety Queue使用時は受付後もLeaseを保持し、消費後に解放する。1176の直接解放経路ではこの遅延処理と再送を検証できない。|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1418,1446,1470,1487; requirements/07-conflict-and-gates.md:188: 静的照合
- CASE|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts|1522|残す|判断通知の保存、選択肢検証、重複回答、同一CLI Sessionからの明示再開と新Executionを通す。欠落すると回答が再開へ反映されない。|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1537,1601,1648,1678,1696; src/control-server/task-assignment/task-decision-answer.ts:229; requirements/06-task-assignment.md:100: 静的照合
- CASE|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts|1781|残す|待機中にTask Impact、Reservation範囲、他Taskが変わった後の再開を拒否する。古い競合判定で再開すると変更範囲の衝突を許す。|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1784,1791,1803; requirements/06-task-assignment.md:96: 静的照合
- CASE|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts|1836|残す|他人や古いSessionによる回答、およびRunner・Binding・Membership失効等を拒否し回答を未確定のまま保つ。権限失効後の判断確定を防ぐ。|tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1864,1880,1903,1924; requirements/02-project-access.md:89: 静的照合
- CASE|tests/integration/awop-09-23-member-removal/member-removal.test.ts|537|残す|本番構成で参加者を削除し、失敗時のrollback、対象ProjectのTask・Binding更新と別Projectの維持を確認する。失敗すると権限が残存するか無関係な参加を失う。|tests/integration/awop-09-23-member-removal/member-removal.test.ts:613,655,671,709,737; requirements/02-project-access.md:133: 静的照合
- CASE|tests/integration/awop-09-23-member-removal/member-removal.test.ts|778|残す|Memberによる削除と古いProject・Membership snapshotを拒否し、永続状態を維持する。認可や楽観的競合検査が壊れると不正削除される。|tests/integration/awop-09-23-member-removal/member-removal.test.ts:812,833,858,882; requirements/02-project-access.md:127: 静的照合
- CASE|tests/integration/awop-09-23-member-removal/member-removal.test.ts|899|残す|本番Role変更で最後の有効Adminの降格を拒否しDB状態を確認する。削除経路のテストだけではRole変更による管理者喪失を検出できない。|tests/integration/awop-09-23-member-removal/member-removal.test.ts:910,927,931,945; src/control-server/authorization/role-permission-mutation.ts:847; requirements/02-project-access.md:77: 静的照合
- CASE|tests/integration/awop-09-23-member-removal/member-removal.test.ts|955|残す|二人のAdminによる同一参加者の並行削除で成功を一件に限定する。競合制御が壊れると二重成功や不整合が生じる。|tests/integration/awop-09-23-member-removal/member-removal.test.ts:979,992,1011,1020; requirements/02-project-access.md:133: 静的照合
- CASE|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts|429|残す|Project削除で対象のDB行とArtifact本体を除去し、別Projectとユーザーを維持する。境界を誤ると他Projectのデータ損失や対象データの残存が起きる。|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:529,544,555,572,577; src/control-server/persistence/project-deletion-repository.ts:799; requirements/02-project-access.md:131: 静的照合
- CASE|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts|592|残す|実行中TaskがあるProjectの削除を拒否し部分削除を防ぐ。実行と削除が競合するとTaskやProjectの整合性を失う。|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:609,613,619; src/control-server/persistence/project-deletion-repository.ts:357; requirements/02-project-access.md:129: 静的照合
- CASE|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts|641|残す|Artifact本体の削除後にストレージ応答が失敗した場合、本体とDBを維持し失敗を記録する。誤って成功扱いすると保存データを失う。|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:662,664,670,676,684; requirements/02-project-access.md:131: 静的照合
- CASE|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts|710|残す|同一Projectへの並行削除で永続的な成功を一件に限定する。重複操作が両方成功すると削除結果を正しく報告できない。|tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:727,730,734,745; requirements/02-project-access.md:131: 静的照合
- CASE|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts|138|残す|他人のIDをqueryに指定してもSession本人の非公開Requestとpreviewを返し、本文を露出しない。実DBの近接テストは本人の絞り込みを検証するが、このpreviewのシリアライズを同じ形では検証しない。|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:162,175; tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:251; src/app/api/projects/[projectId]/requests/route-implementation.ts:647; requirements/09-interface-and-artifacts.md:33: 静的照合
- CASE|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts|188|残す|Project認可拒否時に非公開一覧を読み出さず404を返す。読み出しが先行すると失効済み利用者の非公開データにアクセスする。|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:198,204,215; src/app/api/projects/[projectId]/requests/route-implementation.ts:615; requirements/02-project-access.md:89: 静的照合
- CASE|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts|219|削除可|正常なProjectContextと利用者IDのAPIからRepositoryへの伝達は実DBテストでも確認できる。空の利用者IDはSession由来の公開経路ではなく、独立した公開操作の回帰を追加しない。|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:233,244; tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:204,229,243; src/app/api/projects/[projectId]/requests/route-implementation.ts:654: 静的照合
- CASE|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts|253|残す|Project・Requester・状態・取下げに加え、最初の本人メッセージを空白正規化し40文字に切る。実DBテストの集合比較では長文previewの回帰を検出しない。|tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:253,293,299; src/control-server/persistence/request-repository.ts:499; tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:204: 静的照合
- CASE|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts|40|残す|固定RoleのRequest作成・計画見直し権限と廃止Roleの受理拒否を検証する。誤変更はViewerへの操作許可や正規利用者の拒否につながる。|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:40; src/control-server/authorization/role-permissions-contract.ts:57; requirements/02-project-access.md:69; requirements/09-interface-and-artifacts.md:71: 静的照合
- CASE|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts|52|残す|公開Role APIが権限編集と廃止Roleを拒否し、現行追加Role操作を転送する。固定権限が編集可能になるか有効な操作が失敗する回帰を検出する。|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:91,104,117; src/app/api/projects/[projectId]/roles/route-implementation.ts:230,252; requirements/09-interface-and-artifacts.md:71: 静的照合
- CASE|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts|138|未判定|モックがINVALID_INPUTを返す際の400変換は確認できるが、現在の公開入力がrouteの入力検証を通過した後に本番mutationのINVALID_INPUTへ到達する具体例を確認できていない。到達可能な入力またはその不存在の確認が必要。|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:138; src/app/api/projects/[projectId]/roles/route-implementation.ts:230,277; src/control-server/authorization/role-permission-mutation.ts:847: 公開経路の到達条件が未確認
- CASE|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts|153|削除可|本番で起こり得るmutation例外の503変換と永続状態のrollbackは実DBテストが検証する。独自codeオブジェクトや読み取り時に投げるgetterはこのモック内の例外で、追加の公開入力ではない。|tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:153; tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:54,60,69; src/app/api/projects/[projectId]/roles/route-implementation.ts:293: 静的照合

## Findings

- 報告（未検証）: 削除可の判断は、記載した代替テストが維持され、必要なDB統合テストとして実行されることを前提とする。
- 報告（未検証）: Project削除の統合テストはサービスからDBまでを検証する。ブラウザーの公開ルート全体を通す証拠としては扱っていない。

## Follow-up

- Role APIの138行について、routeで受理される入力と本番mutationの入力・監査検証を突き合わせ、INVALID_INPUTに到達する具体例を確認する。
