# native-error-dashboard-map-audit-20261102 実行Summary

- Task: native-error-dashboard-map-audit-20261102
- Worker: slot-1
- Attempt: 805b61e9-24d5-4b2e-ad64-9bca8d1a79fc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T21:53:19.221Z

## 実行結果

本番ルートの応答を維持する目的なら、両read-model invariantの識別メタデータは不要で、固定メッセージのErrorに置き換えられる。ただし、現在の公開export、Errorのname・code、Dashboard内の同一インスタンス再送出、Mapテストのidentity guardは変わるため、完全に同一の内部挙動ではない。Project scope denialとMap repository unavailableは別系統として維持する必要がある。

## 変更Path

- なし

## 検証

- shasum -a 256 対象6ファイル: 指定された全SHA-256 prefixが一致。テスト、実装、ネットワーク操作は契約に従い実行していない。

## Findings

- 報告（未検証）: 確認済みソースSHA-256: src/control-server/persistence/project-dashboard-read-model-contract.ts=2c6ef0aa542463ed73b457bcea6b43bd21248abe5951647e899df69c7aff2a40、project-dashboard-read-model-mapping.ts=914e96ac9459734c480755bd24e63e3734fc31f795a919aad38b43229f2b94ed、project-dashboard-read-model-reader.ts=da9eec027911f35e73e64ccb9055c1ead642ee09dba82ac0d1061a28d9b5fb1a、project-map-read-model-mapping.ts=420e265578c2e4adadc7402f3ff3a7e412e2d75372263b531f5f072bade98a4b、project-map-read-model-reader.ts=bb0baba22ab7dcb3c75fa913a4fe33de554113141fee4a0ac0feeb7fc149b54a、project-map-read-model-repository.ts=7b190f38d78a287303dd31d246a5e9647b6d6b1438bf947382b3b0e98c4988e2。
- 報告（未検証）: 両factoryは固定messageと固有codeを持つErrorを作り、defineErrorFamilyがnameを設定してWeakSetに登録する。guardはcodeやnameの一致ではなく、そのモジュールで発行したオブジェクトのidentityを検査する。fieldは付与しない。参照: src/control-server/persistence/project-dashboard-read-model-contract.ts:13、project-map-read-model-mapping.ts:13、src/shared/error-family.ts:2（SHA-256 81440cb4c9435d0c2761af692c7ffbc16278ff135493c12db4686dc0eb8b4b7e）。
- 報告（未検証）: Dashboardの生成箇所はmapping.ts:90のfailInvariantとreader.ts:860-862のcatchである。failInvariantは同mapping、reader.ts:163、233、242-243、581、676、688-740、project-dashboard-read-model-map-mapping.ts:57-477、project-dashboard-read-model-integration-mapping.ts:52-567から呼ばれる。入力の不正なProjectContextもmapping.ts:181-185でinvariantへ変換する。readerのcatchは同じfamilyが発行したものだけ同一オブジェクトで再送出し、それ以外を固定messageに包む。読取に失敗したDB例外も安全に置き換えるこのcatchは残す必要がある。
- 報告（未検証）: Mapの生成箇所はproject-map-read-model-mapping.ts:212-213のfailInvariant、project-map-read-model-reader.ts:67-68のfailUnavailable、project-map-read-model-repository.ts:46-47、112-113。mappingのguardはProject照合、パス、generation、immutable snapshot、証拠の系譜と循環などを検査する（同mapping.ts:346、509-544、655-848）。readerは不正context、client、query ID、generationを拒否し、repository viewではRepeatableReadを使う（reader.ts:71-96、107-140）。これらの検査やtransactionを変更しないことが前提。
- 報告（未検証）: 本番compositionはsrc/auth/server-bootstrap.ts:1742-1752でDashboard、1844-1850でMapを接続する（SHA-256 13b8476ff2f447eb907af94a1cefdd7b506200433786c6137e658df3f89d17b9）。DashboardとTask詳細は認証・認可後に読み、例外を一律503 PROJECT_DASHBOARD_UNAVAILABLEへ変換する（src/app/api/projects/[projectId]/dashboard/route-implementation.ts:34-55、tasks/[taskId]/route-implementation.ts:34-55）。integration-confirmationはreadTaskの失敗を権限判定ではfalse、通常読取では503にし（同route-implementation.ts:304-315、353-361）、finalizerとcommentsも安全なunavailable応答にする（各route-implementation.ts:325-333、:212-220）。これらはinvariantのcode・name・field・identityに分岐しない。
- 報告（未検証）: Mapルートは認証・認可後にreadMapを呼び、repository unavailableのみ403 PROJECT_MAP_ACCESS_DENIED、それ以外を503 PROJECT_MAP_UNAVAILABLEにする（src/app/api/projects/[projectId]/maps/route-implementation.ts:36-60、route-response.ts:47-56）。repository unavailable guardはWeakSetではなくown data propertyのcodeを読み、別モジュール由来の値も受け入れ、継承値・accessorは拒否する（project-map-read-model-repository.ts:9-23、tests/project-maps/repository-view.test.ts:14-22）。このcodeとguardをinvariantの削除に巻き込んではならない。
- 報告（未検証）: 別のPROJECT_SCOPE_DENIEDはsrc/control-server/persistence/project-context.ts:7-12、75-94で定義される。DashboardとMapの入力正規化は現在それをinvariantに変換する一方、Dashboard setup readerはrequireProjectContextを直接呼ぶ（project-dashboard-read-model-reader.ts:911-914）。その独立したscope codeと既存の変換位置を維持する。setup readerは共有のDashboard mappingを使い、baseline-analysis setupは例外を503に変換する（src/app/api/projects/[projectId]/baseline-analysis/setup-read.ts:33-41）。自動初期解析にも接続されるため、ルートだけで影響を判断しない。
- 報告（未検証）: 提案: Dashboardはcontract.tsのfamily/exportを整理し、mapping.ts:90とreader.ts:860-862で固定message Errorを使用する。reader catchは全例外を新しい固定message Errorに変換し、元例外をcauseやmessageに載せない。Mapはmapping.ts:212、reader.ts:67、repository.ts:46-47、112-113を同じ固定message Errorに置き換え、reader.ts:228-232のexportsを整理する。既存helperは多数の検査の共通入口として残せる。repository-viewで使われるDashboardのsafeIdentifier等がDashboard invariantを投げる既存挙動も維持する。
- 報告（未検証）: 必要なテスト変更はtests/project-maps/map-read-api.test.ts:10、189-241、404、505-555のidentity guard依存を、失敗することと安全な固定messageを確認する検証へ変更すること。tests/project-maps/repository-view.test.tsの独立したrepository unavailable guardと403/503の検証は維持する。関連検証対象はtests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts、tests/unit/project-analysis-setup.test.ts、tests/project-maps/map-read-api.test.ts、tests/project-maps/repository-view.test.ts、tests/integration/project-maps/awop-09-19-c19-map-read.test.ts、tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts。Project分離、権限失効、stale generation、snapshot、機密を含む例外の安全な503、repository unavailableの403を確認する。
- 報告（未検証）: 推奨検証: package.jsonのtypecheck対象、該当unit/routeテスト、lint、git diff --check。DB統合テストは専用Test DBで実行し、tests/integration/project-maps/awop-09-19-c19-map-read.test.ts:198のopt-in skipを成功扱いしない。最終統合時はnpm run checkと必要なCI DB gateを確認する。
- 報告（未検証）: 未解決: リポジトリ外の未確認consumerがexportされたinvariant code、name、guardまたは同一Error identityに依存する可能性は、このread scopeだけでは否定できない。Dashboard catchで毎回新規Errorにするとstackとidentityが変わる。対象scope内の本番ルートはそれらを利用しないが、完全互換が要件なら削除前に所有側で契約を確認する必要がある。

## Follow-up

- なし
