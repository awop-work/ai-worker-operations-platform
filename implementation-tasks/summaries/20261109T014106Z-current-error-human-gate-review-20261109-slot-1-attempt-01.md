# current-error-human-gate-review-20261109 実行Summary

- Task: current-error-human-gate-review-20261109
- Worker: slot-1
- Attempt: 5e275622-1184-4429-b47f-b08800162ebc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T01:41:06.471Z

## 実行結果

読み取り専用で両境界を調査した。Human Gate readのエラー分類は、入力検証とストア呼び出しの境界を分ければ発行済みエラーのレジストリなしに維持できる。Cancel auditのレジストリも処理やrollbackには不要だが、既存の診断における真正値と偽装値の区別は別途扱う必要がある。

## 変更Path

- なし

## 検証

- 実行なし: 契約に従い、テスト、実DB、ブラウザー、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 【確認済み：Human Gate read】src/control-server/persistence/human-gate-read-repository.ts:229、:357では入力不正、ストア障害、永続化データの不整合を独自Errorで分類し、defineErrorFamilyのWeakSetで再送出を判定する。src/app/api/projects/[projectId]/human-gates/route-serialization.ts:705、:719は発行元ではなくown data propertyのcodeで分類し、入力不正を400、ストア障害・不整合・未知の例外を503にする。collection GET、itemの事前read、更新後readはいずれもこの変換を使う。
- 報告（未検証）: 【確認済み：認可とデータ】route-implementation.ts:373では認可結果を要求Project、session、operation、permissionVersionに結び付け、:476では認証済みviewerとAdmin能力を渡す。read repositoryの:246、:273、:304、:381は発行済みProjectContext、viewer、Project条件、行の型・Project・Gate IDを検証する。project-context.ts:100の発行済みcontextはProject整合性のための実際の境界であり、エラーの発行管理と一緒に削除してはならない。Browser serializerは固定projectionを使い、persisted reasonをそのまま公開しない。
- 報告（未検証）: 【提案：Human Gate read】read/listの戻り値を成功値と入力不正の判別可能な結果に変更し、入力検証でのみ入力不正を返す。routeの3箇所でその結果を400に変換し、ストア呼び出しや行変換からの例外は固定メッセージの組み込みErrorとして扱い503にする。これによりread専用のコード型、decorated Error factory、is判定とWeakSetを削除できる。list/read port、routeのモックと利用側の更新が必要。ストア例外のcodeやmessageをそのままrouteへ流すと、入力不正を装う障害が400になったり詳細が漏れたりするため、ストア例外は必ず境界で正規化する。既存のserializerが他のdecision/resubmission errorに使う分類は維持する。
- 報告（未検証）: 【確認済み：既存Human Gateテストと追加対象】tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:452、:624、:757、:787、:796には不正projection、viewer、偽ProjectContext、異なるGate ID、認可結果の不整合の確認がある。tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:964には別Projectのreadがある。変更時は、入力不正の400、未知のストア例外と不正行の503、偽装された入力不正codeを持つストア例外の503をcollectionとitemの経路で確認し、Project条件・viewer条件・更新後readの失敗も維持する。
- 報告（未検証）: 【確認済み：Cancel audit】src/control-server/task-assignment/cancel-audit-boundary.ts:136のownValueは、自分が投げたErrorをcatch内で識別するためにレジストリを使う。descriptorの取得だけをtry/catchし、取得後に欠落・accessorを判定すれば再識別は不要。:194のreason検証、:295の入力検証、:402の安全なscalarへの写像は残す。cancel-state-machine.ts:903とcancel-terminal-transaction-input.ts:451はreason検証の例外を種類に依存せず入力エラーへ変換する。
- 報告（未検証）: 【確認済み：rollback】cancel-state-machine.ts:1151、:1662はAudit port未設定なら変更前に失敗し、変更後のappendに同じtransactionを渡してawaitする。task-state-repository.ts:1585、:1634はtransaction内で実行し、Cancel state machine以外の例外をpersistence errorへ変換する。Audit失敗を正常な戻り値に変えたりtransaction内で握りつぶしたりするとrollbackが失われる。tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:374にはappend失敗時のTask、Claim、Lease、Execution、履歴、Auditのrollback確認があるが、今回実行していない。
- 報告（未検証）: 【提案と制約：Cancel診断】tests/load/database-fair-dispatch-cancel-diagnostics.ts:50は発行済みCancel audit errorだけを分類し、対応テスト:32、:48は真正値のcode/fieldと偽装値のOTHERを確認する。単なるname、code、cause、instanceofによる置換はその区別を維持できない。最小の削除案はboundaryから固定メッセージの組み込みErrorを投げ、診断のCancel専用分類をOTHERへ統一することだが、真正な診断の分類情報が失われる。真正な分類の維持が必要なら、例外の識別に依存しない明示的な内部診断結果・通知経路を設計し、偽装入力がその経路を作れないことと、通知が例外伝播を妨げないことを確認する必要がある。どちらの場合もmessage、stack、入力値を診断へ出さない。
- 報告（未検証）: 【追加対象：Cancel】unsafe reasonとaccessor／例外を投げるproxyに対する安全な失敗、reason呼び出し側の入力エラー変換、真正・偽装診断の選択した仕様、Audit append失敗の例外伝播をfocused unit testで確認する。実DBでの同一transaction rollbackは既存integration testを環境が許す時点で再実行する。

## Follow-up

- Cancel auditの真正な診断について、既存のkind/code/fieldを維持する必要があるかは未確定。維持する場合は明示的な診断経路が必要であり、OTHERへの統一は観測可能な診断上の変更となる。
