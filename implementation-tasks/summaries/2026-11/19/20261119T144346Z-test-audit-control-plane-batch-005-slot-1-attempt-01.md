# test-audit-control-plane-batch-005 実行Summary

- Task: test-audit-control-plane-batch-005
- Worker: slot-1
- Attempt: 3d4746ea-c16b-4734-bcf7-818a942a8579
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:43:46.250Z

## 実行結果

読み取り専用の静的監査。15件の静的 test 宣言が15件の実行時テストを登録し、登録を増やすループはない。主分類は D=14、U=1、A/B/C/E/F=0。D は現行CIでテスト本体が実行されないという状態であり、検出対象の価値が低いという意味ではない。個々の価値、重複の有無は別途記載した。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的なソース・CI設定の読み取り: 完了。テストやコマンドは実行していない。

## Findings

- 報告（未検証）: CI根拠: package.json:43-45,52 の通常チェックはコンパイル済みテストを探索するが、.github/workflows/ci.yml:33-39 は RUN_DATABASE_INTEGRATION=0。対象14件は tests/integration/awop-02-02-project-database.ts:14、tests/integration/awop-02-03-role-permission/fixtures.ts:44 の opt-in で skip される。PRのDB gate (.github/workflows/ci.yml:41-105) と手動DB gate (.github/workflows/ci.yml:158-199、.github/actions/run-foundation-database-gates/action.yml) の登録に対象はない。.github内の対象パス検索でも登録なし。明示的に opt-in し専用DBを用意するローカル実行では実行可能で、Dは現行CIについての判定。15件目の分類器テストだけは skip 指定がない。CI実績自体は未確認。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:150 — D; Project・作成者ACTIVE Admin・Repository・3種Auditの永続化と、Audit追加時のtransaction内可視性を検査。価値候補A: 作成の実DB原子性・Audit境界。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:189 — D; Repository省略時にProjectとAdminが作られ、戻り値null・Repositoryなしを検査。価値候補A: Repository未登録でのProject作成フロー。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:221 — D; 同一作成者が別Projectを2つ作り、それぞれのMembershipと別Repositoryの所属を確認。価値候補A: Project分離、ただしfindManyにorderByがなく結果順序依存の不安定性がある。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:281 — D; Membership Audit sinkの例外を注入し、例外伝播とProject、Membership、Repository、Role等8種類の残存ゼロを検査。価値候補A: 実DBでのAudit失敗時ロールバック。末尾の3件のcountはassertNoProjectStateと重複するが、テスト全体の重複を意味しない。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:320 — D; 重複Repository IDで公開ownership conflict、DB一意制約、失敗Project側8種類の残存ゼロと既存Repository維持を検査。価値候補A: 実DB制約と作成のロールバック。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:384 — D; stale restore generationの拒否と未発行projectId入力の拒否、stale Project不在を検査。価値候補A: stale fenceと入力信頼境界。ただし後者のIDに対するDB残存の検査はない。
- 報告（未検証）: tests/integration/awop-02-02-project-transaction.test.ts:415 — U; DBエラー分類および制約エラー検査helperが非一意違反を受け入れないことを検査。実DBではなく検査補助の信頼性に関わるため、Cと断定できない。CI通常チェックでskip指定なし。単一のtest内ループは、23505、P2002、P1001、P1002、P1017、P2010/meta 42P01、P2010/meta 42601、P2034、空objectの9入力、さらに既分類文字列 PRISMA_P2002 の1入力を検査し、10件の登録にはならない。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:25 — D; Membership Audit失敗注入時にPATCH 503と安全なエラーを返し、role/versionが元のままとなることを実DBで検査。価値候補A: 認可済み変更のAudit原子性。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:81 — D; 廃止されたpermission PATCHを400で拒否し、VIEWER/TASK_VIEWのenabled/version維持を検査。価値候補A: 旧入力拒否と永続状態保護。互換性が問題となるためFとは断定しない。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/input-gates.test.ts:20 — D; CSRF欠落で403、余分なフィールドを含むpermission入力で400と安全なエラーを検査。価値候補A: CSRFと入力拒否。ただしpermission種別そのものが廃止されているため、この2番目のassertionは余分なフィールドだけが拒否原因であることを識別できない。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:24 — D; 永続SessionとMembershipに基づくProject AdminのPROJECT_VIEW GET成功とレスポンス全体を検査。価値候補A: 認証・Project scope・公開レスポンス。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:55 — D; seeded 3 roles・27 permissions・有効数9/6/2、3種類の許可GET、2種類の拒否GET、permission PATCHの400と監査イベントなしを検査。価値候補A: 固定Roleと権限境界。テスト内ループのパラメータは有効数(PROJECT_ADMIN,9)/(MEMBER,6)/(VIEWER,2)、成功(Admin,ROLE_PERMISSION_MANAGE)/(Viewer,PROJECT_VIEW)/(Member,REQUEST_CREATE)、拒否(Member,ROLE_PERMISSION_MANAGE)/(Viewer,REQUEST_CREATE)。いずれも新規test登録ではない。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:24 — D; 他ProjectからのGET/PATCHに共通403を返し、他Project Adminのrole/versionを維持することを検査。価値候補A: cross-Project認可と安全な拒否。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:74 — D; MemberのPATCH拒否、AdminによるMember→Viewer成功、公開レスポンスとDB version 1を検査。価値候補A: Role変更の認可と永続化。
- 報告（未検証）: tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:143 — D; 作成者本人のAdmin降格拒否、permission編集2種類と再要求の400、保存済み権限・version維持を検査。価値候補A: 管理者保護と固定permission。ただし requirements/02-project-access.md:77 は作成者自身の降格を最後のAdmin保護とは別に禁止するため、このケースは最後のAdmin制約だけを独立に検出できない。また staleMutation は廃止permission入力で expectedVersion=0 のままで、stale version拒否の検証ではない。
- 報告（未検証）: 価値候補Aは重要境界を示す暫定評価であり、同一入力・観測結果・故障を検出する安定した代替テストの網羅的比較は未実施。B/Eには具体的代替を確認できず、推測で分類していない。仕様根拠は requirements/02-project-access.md:36,51,69-81。ベースライン926772ffe2e8b13644de942190671860012db6c7は依頼側提示値であり、独立したGit HEAD検証は行っていない。

## Follow-up

- CIでの保護が必要な14件について、重要な検出対象を維持する既存DB gateまたは対象テストを特定し、実行コストと重複を個別に比較する。
- 最後のAdmin保護は作成者保護に隠れない入力で、stale versionは有効なrole変更入力でそれぞれ検証することを検討する。
