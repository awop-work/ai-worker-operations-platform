# test-case-audit2-cp-map-applies-and-version-identity-1-part-b 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-1-part-b
- Worker: slot-2
- Attempt: 0b3c4bdc-8eba-4541-aced-ac1bfc0794ec
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:19:29.683Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定14宣言を静的に照合した。判定は残す11件、統合後削除可2件、削除可1件。テストやDBは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-08-09-c1-map-domain-e2e.test.ts|270|残す|古い版の再提出、承認後の再確認、実DBへの適用と証跡保存が壊れると古いMapの適用や不完全な成果が残る。Gate部分にはスタブがあり、全経路の実API検証ではない|tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:308,323,560,1306,1388,1423; src/control-server/persistence/task-impact-workflow-repository.ts:101; requirements/08-maps.md:66,150: 照合済み
- CASE|tests/integration/project-maps/awop-09-19-c19-map-read.test.ts|198|残す|実DBの版別Node・Edge・Evidence、Project分離、基準Commit不一致時の503が壊れると別Projectや古いMapを表示する。モックの投影テストでは実クエリや保存参照を代替できない|tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:206,215,234,248; tests/project-maps/map-read-api.test.ts:178; src/control-server/persistence/project-map-read-model-reader.ts:137: 照合済み
- CASE|tests/integration/project-maps/awop-09-19-c19-map-read.test.ts|271|残す|保存済み進捗の基準Commit・Root・Map・Digest・復元世代・Bindingが変わると進捗を非表示にする必要がある。誤表示は別の解析を実行中と見せる。純粋な投影テストではDBからの選択を代替できない|tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:285,298,306,310; tests/project-maps/viewer-progress.test.ts:67; requirements/08-maps.md:132,134: 照合済み
- CASE|tests/project-maps/repository-setup-projection.test.ts|34|残す|Repository AのBaselineがある状態でBの初期解析を開始でき、BのDraftがAの表示を上書きしない必要がある。失敗すると複数Repositoryで開始不能または誤表示になる。Dashboardの投影経路を直接検証する|tests/project-maps/repository-setup-projection.test.ts:34; src/control-server/persistence/project-dashboard-read-model-reader.ts:540; requirements/08-maps.md:132: 照合済み
- CASE|tests/project-maps/repository-setup-projection.test.ts|51|残す|選択Repository、Commit、Binding、Rootまたは基準Mapが異なるDraftをDashboardに出すと古い解析をレビュー対象と誤認する。近いviewer側の検証は別の読取投影であり同じ呼出元ではない|tests/project-maps/repository-setup-projection.test.ts:51; tests/project-maps/viewer-progress.test.ts:80; src/control-server/persistence/project-dashboard-read-model-reader.ts:540: 照合済み
- CASE|tests/project-maps/repository-setup-projection.test.ts|62|残す|期限境界や古い基準のBindingで開始可否と進捗表示を誤ると、解析の再開や再実行を誤案内する。CLAIMED期限切れでは表示はEXPIREDでも開始不可という組合せを含む。viewer側の期限表示とは異なるDashboard出力である|tests/project-maps/repository-setup-projection.test.ts:62,84; tests/project-maps/viewer-progress.test.ts:58; src/control-server/persistence/project-dashboard-read-model-reader.ts:540: 照合済み
- CASE|tests/project-maps/repository-view.test.ts|45|残す|Repository選択時に共有Rootと候補を保持し、他RepositoryのMapと古いDraftを除外する。クエリ条件が壊れると別構成を表示する。実DB進捗テストはこの候補・Draftの組合せを代替しない|tests/project-maps/repository-view.test.ts:45; tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:271; src/control-server/persistence/project-map-read-model-reader.ts:116,142; requirements/08-maps.md:132: 照合済み
- CASE|tests/project-maps/repository-view.test.ts|71|残す|Repository選択、無効な選択や重複パラメータ、従来形式のHTTP応答が壊れると閲覧不能または不正な応答になる。認可結果はスタブなので各ロールの実権限設定を証明するテストではない|tests/project-maps/repository-view.test.ts:71,73,80,85,89; src/app/api/projects/[projectId]/maps/route-implementation.ts:41,48,56; requirements/08-maps.md:134: 照合済み
- CASE|tests/project-maps/repository-view.test.ts|100|統合後削除可|読取例外をアクセス拒否403に誤分類すると障害を権限不足と誤認する。通常のErrorによる503は既存テストで確認済みだが、旧コード形状のthrowは未代替。削除するなら同形状を既存503ケースに追加する|tests/project-maps/repository-view.test.ts:96; tests/project-maps/map-read-api.test.ts:357; src/app/api/projects/[projectId]/maps/route-implementation.ts:56: 照合済み。現在の読取実装は利用不能を戻り値で表し、旧コード形状のthrowは注入した異常値である。
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|71|残す|Project所有のRootとRepository・Commit・Digestを伴うMap Versionの区別が崩れると版の帰属を特定できない。文字列検査はDB挙動を証明しないが現行Prismaモデルの構造を確認する|tests/unit/awop-08-01-map-schema-contract.test.ts:71; prisma/models/map-artifact-audit.prisma:1,15; requirements/08-maps.md:126,192: 照合済み
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|94|残す|Nodeの正規ID、版への所属、同一版内の親・統合先、Task Impactの参照が崩れると履歴や競合対象を誤る。文字列検査のみでは実DB制約の有効性は保証しない|tests/unit/awop-08-01-map-schema-contract.test.ts:94,116,122,142; prisma/models/map-artifact-audit.prisma:45,66; requirements/08-maps.md:176,184: 照合済み
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|145|残す|既存NodeのRepository帰属が曖昧な移行やNULL Repositoryを含む重複IDで、誤ったNode同一性が残る可能性がある。この検査は移行SQL内の条件を確認するだけで、移行実行や後続migration適用後の制約を証明しない|tests/unit/awop-08-01-map-schema-contract.test.ts:145; prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql:158; requirements/08-maps.md:176,184: 照合済み
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|168|残す|別Projectや別版のEvidence・Nodeへの参照、参照先の連鎖削除が可能になるとMapと証跡の整合性が壊れる。旧migrationの文字列確認であり、現在のDB制約を実行検証する代替ではない|tests/unit/awop-08-01-map-schema-contract.test.ts:168,186; prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql:128; tests/integration/awop-08-01-map-integrity/negative-cases.ts:94,300; requirements/08-maps.md:184,194: 照合済み
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|209|統合後削除可|初期migrationのCHECK文字列は後続migrationを反映せず、Rootが常に0という検査対象は現行仕様と異なる。一方、Node状態、MERGEDの統合先、Impactの状態・操作の制約を削除時に失わないよう、全migration適用済み専用DBで不正値拒否とRootの非負・更新可能性を検証するケースに置き換える|tests/unit/awop-08-01-map-schema-contract.test.ts:209; prisma/migrations/00000000000013_awop_08_04_review_corrections/migration.sql:37; prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql:147,163; requirements/08-maps.md:126,150,199: 照合済み。置換テストはまだ存在を確認しておらず、無条件では削除できない。

## Findings

- 報告（未検証）: 上記のCASE判定を再集計すると、残す11件、統合後削除可2件、削除可0件である。
- 報告（未検証）: 旧migrationの文字列検査は現行DBの制約を証明しない。特にRootのversion_number = 0制約は後続migrationで非負制約に変更されている。
- 報告（未検証）: 実DB統合テストにはopt-inによるskip条件がある。今回の調査は読み取り専用であり、実行結果やCIでの実行状況を成功と判定していない。

## Follow-up

- なし
