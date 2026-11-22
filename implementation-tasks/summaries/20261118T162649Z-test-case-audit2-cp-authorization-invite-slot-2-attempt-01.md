# test-case-audit2-cp-authorization-invite 実行Summary

- Task: test-case-audit2-cp-authorization-invite
- Worker: slot-2
- Attempt: aa06faaa-1b6d-407d-aac8-9503840b98e7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:26:49.632Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定18宣言を静的に照合した。12件は残す、1件は削除可、2件は代替の必須化後に削除可、3件は追加の検証統合後に削除可と判定した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|82|統合後削除可|管理者への招待情報返却と秘密情報の非露出が壊れると、管理画面の表示不良や情報漏出が起きる。DB統合テストが同じレスポンスと非露出を検証するため、そのテストがskipされない必須Gateであることを確認した後に削除できる|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:466、:511、:531; src/app/api/projects/[projectId]/invites/route-implementation.ts:281: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|107|残す|認可拒否時に一覧取得が先行すると、拒否応答でも不必要な機密データ読取が発生する。近いDB統合テストは403を確認するがlist呼出し回数を検証しない|tests/project-invites/awop-09-19-c16-invite-read.test.ts:107; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:539; src/app/api/projects/[projectId]/invites/route-implementation.ts:292: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|124|統合後削除可|有効な招待がないProjectで空配列を返せないと管理画面が正常な空状態を扱えない。DB統合テストが同じ200と空配列を検証するため、skipされない必須Gateであることを確認した後に削除できる|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:572、:598; src/app/api/projects/[projectId]/invites/route-implementation.ts:300: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|133|統合後削除可|ProjectまたはPENDING条件が欠落すると他Projectや終了済みの招待が混入し、並び順の変更は一覧順を変える。DB統合テストは両方のフィルタを観測するが、複数のPENDING行による順序は検証しない。順序が必要なら同テストに複数行と期待順を追加してから削除する|src/control-server/persistence/invite-repository.ts:635; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:296、:511: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|200|統合後削除可|不正なpermissionVersionと管理者以外のRoleが同時に返る場合、503と403の優先順位が変わり得る。174行のテストへ両条件の組合せと応答・読取停止を追加すれば統合できる。Proxyのプロパティ読取順自体は外部から観測される製品要件としては確認できない|tests/project-invites/awop-09-19-c16-invite-read.test.ts:174、:200; src/app/api/projects/[projectId]/invites/route-implementation.ts:188: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|227|残す|招待発行の依存先が秘密を含む例外や偽のエラーコードを投げた場合、その内容や誤った業務エラーを返すと情報漏出や誤案内になる。確認コード経路の例外テストは別のハンドラであり代替にならない|src/app/api/projects/[projectId]/invites/route-implementation.ts:261; tests/invites/confirmation-code-route.test.ts:260: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|262|残す|発行・再発行・取消・辞退の各依存先が競合または入力不正を返す場合にHTTP応答を誤ると、利用者が競合と入力不正を区別できない。確認コード経路の近いテストはこれらのハンドラを実行しない|tests/project-invites/awop-09-19-c16-invite-read.test.ts:261; src/app/api/projects/[projectId]/invites/route-implementation.ts:270; tests/invites/confirmation-code-route.test.ts:281: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|63|残す|管理者向け参加者一覧のRole、作成者識別、versionのシリアライズが壊れると管理画面が誤った状態を表示する。DB統合テストも一覧を検証するが、対象テストの非ゼロversionは検証しない|tests/project-members/awop-09-19-c16-membership-read.test.ts:63; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:477; src/app/api/projects/[projectId]/members/route-implementation.ts:370: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|112|残す|認可拒否時に参加者一覧を先に読むと拒否応答でも不要な個人情報読取が起きる。DB統合テストの403確認はlist未呼出しを直接確認しない|tests/project-members/awop-09-19-c16-membership-read.test.ts:112; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:539; src/app/api/projects/[projectId]/members/route-implementation.ts:490: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|129|削除可|このケースは別Projectを指定するが認可依存先が常にDENIEDを返すため、112行のDENIED応答と同じ分岐を確認する。実際のProject横断拒否はDB統合テストが別途検証する|tests/project-members/awop-09-19-c16-membership-read.test.ts:112、:129; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:572: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|138|残す|認可後の一覧が空の場合、空配列を返せないと呼出し側が空状態を扱えない。近いDB統合テストの空一覧は招待用であり、この参加者ハンドラの代替ではない|tests/project-members/awop-09-19-c16-membership-read.test.ts:138; src/app/api/projects/[projectId]/members/route-implementation.ts:490; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:598: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|147|統合後削除可|Project条件や表示名の代替処理が壊れると他Projectの参加者混入や名前の欠落が起きる。DB統合テストはProject分離とGitHub名へのfallbackを観測するが、問い合わせ順序を直接検証しない。必要な順序を複数行で確認する代替を追加してから削除する|src/control-server/persistence/membership-repository.ts:532、:601; tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:477: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|68|残す|複数ユーザーの追加Role一覧のグループ化が壊れると管理者に誤った割当が表示される。近いDB統合テストは1ユーザーのみで、複数ユーザーの結果を代替しない|tests/unit/awop-09-21-c15-additional-role-read.test.ts:68; tests/integration/awop-09-21-c15/additional-role-read.test.ts:141; src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:266: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|101|残す|廃止されたRoleが一覧依存先から返る場合、正常な割当として表示すると古い権限状態を誤認させる。実Repository側にも検証があるが、このケースはroute境界で不正な行を503へ変換することを確認する|tests/unit/awop-09-21-c15-additional-role-read.test.ts:101; src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:289、:367; src/control-server/persistence/role-permission-repository.ts:396; requirements/02-project-access.md:83: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|122|残す|認可拒否時に割当一覧を先に読めば、拒否応答でも不要なProject情報読取が発生する。DB統合テストは403を確認するがlist未呼出しは確認しない|tests/unit/awop-09-21-c15-additional-role-read.test.ts:122; tests/integration/awop-09-21-c15/additional-role-read.test.ts:182; src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:349: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|141|残す|Project条件やACTIVEかつ未脱退の条件が欠落すると、他Projectや離脱者の割当を表示する。近いDB統合テストは離脱前に対象Roleを解除しているため、非アクティブ条件単独の故障を検出できない|src/control-server/persistence/role-permission-repository.ts:396; tests/integration/awop-09-21-c15/additional-role-read.test.ts:158、:199; requirements/02-project-access.md:36: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|182|残す|不正なユーザーIDが入力または保存行から渡る場合、検証が欠落すると不正な識別子での検索や不正行の公開につながる。入力と永続行の双方、および境界値を確認する|tests/unit/awop-09-21-c15-additional-role-read.test.ts:182; src/control-server/persistence/role-permission-repository.ts:184、:296、:373、:396: 静的照合
- CASE|tests/unit/awop-09-21-c15-additional-role-read.test.ts|217|残す|DB読取が失敗した際、例外がそのまま返ると内部情報が露出し、安定した障害応答も得られない。101行は不正な戻り値の処理であり、依存先がthrowする経路の代替ではない|tests/unit/awop-09-21-c15-additional-role-read.test.ts:101、:217; src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:359: 静的照合

## Findings

- 報告（未検証）: 代替として挙げたDB統合テストには実行条件があり、skipを成功として扱えない。必須Gateへの組込みと実行結果は、この読み取り専用調査では確認していない。
- 報告（未検証）: 追加Role関連の現行要件は作成・計画見直し専用Roleを廃止している。対象テスト群の既存経路の削除可否と、機能自体の整理は別の判断である。

## Follow-up

- なし
