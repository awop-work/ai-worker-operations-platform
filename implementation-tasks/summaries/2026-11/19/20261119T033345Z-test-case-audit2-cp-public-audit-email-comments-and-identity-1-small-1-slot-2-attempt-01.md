# test-case-audit2-cp-public-audit-email-comments-and-identity-1-small-1 実行Summary

- Task: test-case-audit2-cp-public-audit-email-comments-and-identity-1-small-1
- Worker: slot-2
- Attempt: 6815ac64-e207-46a7-bff3-9c12c8c8486a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:33:45.783Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の12宣言を照合した。7件は残す、4件は削除可、1件は代替検証への統合後に削除可と判断した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-09-07-invite-mail-adapter.test.ts|158|削除可|確認コード配信で余分なProject情報やコードを配信記録へ渡すと秘匿境界が壊れる。同じlifecycleのfake adapterを使うunitが送信フィールド、コード正規化、記録の秘匿を検証する。現行compositionは宛先をInviteから与える。|tests/unit/invite-lifecycle.test.ts:658; src/auth/invite-production-composition.ts:105; requirements/09-interface-and-artifacts.md:166: 静的照合
- CASE|tests/integration/awop-09-07-invite-mail-adapter.test.ts|190|削除可|Inviteと異なる宛先指定は誤送信の危険があるが、同じlifecycleのunitが拒否と配信・記録なしを検証する。現行compositionはサーバー側Inviteの宛先を指定する。|tests/unit/invite-lifecycle.test.ts:692; src/control-server/invite/invite-lifecycle.ts:529; src/auth/invite-production-composition.ts:132: 静的照合
- CASE|tests/integration/awop-09-07-invite-mail-adapter.test.ts|211|削除可|配信失敗時の安全なエラー、失敗・成功記録とInvite状態維持はunitが検証する。同一コードでの直接再送は旧コード失効の検証にはならず、実際の再発行と旧コード失効はproduction compositionのDBテストが検証する。|tests/unit/invite-lifecycle.test.ts:713; tests/integration/awop-invite-production-composition.test.ts:172; requirements/02-project-access.md:56: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|136|統合後削除可|マイグレーション適用漏れやappend-only guard欠落は監査改ざんにつながる。252行はUPDATE・DELETE拒否を実DBで確認するが、TRUNCATE拒否とmigration履歴は確認しない。削除前に同テストへTRUNCATE拒否と必要なmigration適用確認を統合する。trigger名の存在だけでは有効な拒否を証明しない。|tests/integration/awop-09-10-audit-event-store.test.ts:140; tests/integration/awop-09-10-audit-event-store.test.ts:252; prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql:146: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|175|残す|実DBの初回追記でProject sequence、digest、safe metadataが保存されなければ監査検索と証跡が壊れる。224行は後続sequenceの競合を扱い、この初回保存の内容を代替しない。|src/control-server/persistence/audit-event-store.ts:233; tests/integration/awop-09-10-audit-event-store.test.ts:181; tests/integration/awop-09-10-audit-event-store.test.ts:224; src/auth/invite-production-composition.ts:29: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|198|残す|業務処理と同じ外側transactionが失敗した際に監査だけ残ると実際の状態と証跡が食い違う。実DBで外側rollbackに追従することを確認している。検索用の近接テストはfake DBであり代替しない。|tests/integration/awop-09-10-audit-event-store.test.ts:202; tests/integration/awop-09-10-audit-ingress-search.test.ts:320; src/auth/invite-production-composition.ts:115: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|224|残す|同一Projectへの同時追記でsequence割当が競合すると監査追記が失敗する。実DBで2件の並行transactionが連番を得ることを検証し、単一追記175行では代替できない。|src/control-server/persistence/audit-event-store.ts:233; tests/integration/awop-09-10-audit-event-store.test.ts:228; tests/integration/awop-09-10-audit-event-store.test.ts:175: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|252|残す|通常のDB update・deleteで監査行を改変できれば証跡を失う。実DBで両操作が拒否され、既存行が維持されることを検証する。136行のtrigger名確認だけでは拒否動作を代替しない。|tests/integration/awop-09-10-audit-event-store.test.ts:263; tests/integration/awop-09-10-audit-event-store.test.ts:154; prisma/migrations/00000000000059_awop_09_24_c2_project_deletion/migration.sql:151: 静的照合
- CASE|tests/integration/awop-09-14-C0/task-comment-repository.test.ts|241|残す|同時コメントの順序割当、Project分離、保存失敗時のrollbackやTask状態維持が壊れると、コメント欠落や越境が起きる。APIテストは逐次の1件保存であり同時書込みとDB制約失敗を代替しない。|tests/integration/awop-09-14-C0/task-comment-repository.test.ts:256; tests/integration/awop-09-14-C0/task-comment-repository.test.ts:298; tests/integration/awop-09-14-C0/task-comment-repository.test.ts:336; tests/integration/awop-09-14-C1/task-comment-api.test.ts:73; src/auth/server-bootstrap.ts:1821: 静的照合
- CASE|tests/integration/awop-09-14-C1/task-comment-api.test.ts|73|残す|認証されたコメントの保存・再取得、越境Projectと存在しないTaskの拒否、CSRF拒否が壊れると誤表示や不正書込みにつながる。RepositoryテストはHTTP認可・CSRFを通らない。|tests/integration/awop-09-14-C1/task-comment-api.test.ts:80; tests/integration/awop-09-14-C1/task-comment-api.test.ts:119; tests/integration/awop-09-14-C0/task-comment-repository.test.ts:241; src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:310; requirements/02-project-access.md:75: 静的照合
- CASE|tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts|68|削除可|コメントのGET・POST・DB永続化とCSRF拒否はC1で検証済み。この宣言のHTTP経路は製品サーバーではなくテスト専用dispatcherで、503もroute到達前に注入されるため製品の障害・再試行経路を証明しない。Task詳細の状態維持もC1がDB状態で確認する。|tests/integration/awop-09-14-C1/task-comment-api.test.ts:80; tests/integration/awop-09-14-C1/task-comment-api.test.ts:117; tests/integration/awop-09-14-I2/task-comment-browser-harness.ts:245; tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts:140: 静的照合
- CASE|tests/integration/awop-09-15-C0/current-user-api.test.ts|132|残す|実sessionとDB userの接続が壊れると本人表示や期限切れ拒否に失敗する。unitは同じ応答を検証するが認証とuser読み取りをfakeにしており、実session store・Prisma読み取りとの接続を代替しない。|tests/integration/awop-09-15-C0/current-user-api.test.ts:145; tests/integration/awop-09-15-C0/current-user-api.test.ts:181; tests/unit/awop-09-15-C0-current-user-api.test.ts:54; src/auth/current-user.ts:13; src/app/api/auth/me/route-implementation.ts:89: 静的照合

## Findings

- 報告（未検証）: 確認コードの211行は名前に旧コード失効を含むが、実際には同じ入力を直接再送している。旧コード失効の根拠はproduction compositionの別テストにある。
- 報告（未検証）: コメントのブラウザー統合テストは実ブラウザーやproduction serverの配線を検証していない。失敗応答もテスト用dispatcherが生成する。
- 報告（未検証）: Auditの136行の削除には、TRUNCATE拒否とmigration適用確認の代替が必要。252行の現状だけでは足りない。
- 報告（未検証）: DBテストは実行していない。指定された条件に従い、既存DBへの接続や隔離環境の準備は行わず、ソースとテストの静的照合で判断した。

## Follow-up

- なし
