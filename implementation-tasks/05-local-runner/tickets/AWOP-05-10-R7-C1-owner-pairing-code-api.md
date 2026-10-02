# AWOP-05-10-R7-C1: 本人向け初回Pairing Code API

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 対応要件：requirements/05-local-runner.md 8.1・8.2、今回の利用者依頼
- 見積もり：1人日
- 親：AWOP-05-10-R7
- 所有Repository：awop-control-plane
- 依存：既存AWOP-05-02／05-10／05-11-PR3契約、R7親の固定API契約

## 目的

親の固定HTTP契約を実装。初回発行は既存PrismaPairingCodeStore.issue({ownerUserId,canonicalOrigin})を利用し、既存登録Repository・Production compositionへ最小接続する。認証済み本人以外のOwnerを指定できない。既存reauthentication-codesの認証／CSRF方式を利用。初回発行と再認証を混同しない。Codeと秘密値をLogやSummaryに出さずCache-Control no-store。HTTPや証明書検証を回避しない。Schema／Migration／Protocol pin変更は不要。既存Pairing StoreのGenerationと一回消費を保持。Unitは認証・CSRF・body拒否、専用awop_testの隔離Schema Integrationは発行から既存registerまでを直接確認。Worker環境でDB接続が制限される場合はCoordinatorへ実行を委譲し、Mock成功を実DB成功と扱わない。

## Write Scope

- `src/app/api/runner/v1/pairing-codes/`
- `src/control-server/persistence/runner-registration.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/control-server/runner-transport/remote-cancel-route-dependencies.ts`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- `src/auth/server-bootstrap.ts`
- `tests/unit/awop-05-10-r7-pairing-codes.test.ts`
- `tests/integration/awop-05-10-r7-pairing-codes.test.ts`
- `tsconfig.control-plane-tests.json`
- `scripts/quality/database-gate-test-paths.ts`
- `.github/actions/run-foundation-database-gates/action.yml`

## 受け入れ条件

- [ ] 親の担当成果と固定契約を実装し、必要な正常・拒否動作が成立
- [ ] 必要最小限の対象Test／型検査／diff確認に成功し、未検証Gateを明示
- [ ] 既存受入成果と他者差分を保持し、Scope外変更がない

## 制約・Handoff

実行先は既存GroupのWorker Worktree。既存の未Commit差分はR6／02-12の受入済み成果であり、変更を巻き戻さない。Commit・正式Ticket／Summary変更・外部取得・Apple送信・利用者HOME／Stagingの変更は禁止。CoordinatorがReportと実差分を回収する。追加Write Scopeが必要なら理由と最小PathをReportする。親Ticketを読むこと。

## attempt 2回収後の限定修正

API・認証/CSRF/body拒否Unit成功を確認した。新規Integration Testが標準Test buildに含まれないため、tsconfig.control-plane-tests.jsonのincludeへ当該Fileを追加する。DB Gate選別が明示Listの場合だけscripts/quality/database-gate-test-paths.tsへ追加し、通常CIでskip成功として埋もれない形に揃える。実DB実行はCoordinatorが担当するので接続環境を推測して再試行しない。型検査と対象の検証対象選別だけ確認し、全体Testを繰り返さない。

DB Gate一覧はdatabase-gate-test-paths.tsがComposite Actionのtest-filesから導出しているため、必要な追記先はrun-foundation-database-gates/action.yml（Runner認証）とする。選別コード自体の変更は不要。

## Coordinator実DB検証結果

専用loopback awop_testの隔離Schemaで実行したがFixtureのrestoreGeneration.createでis_current一意制約違反となった。migrate deployにより既定Current Generationが作られており新規Currentの二重作成が原因。製品DBは触っていない。Integration FixtureでMigration後のCurrent Generationを利用するか既存Currentを安全に更新し、Pairing実装を変更せず修正する。Fixture NOWとGeneration日時も整合させる。失敗は部分成果としてIN_PROGRESSを維持し実DBはCoordinatorで再実行する。

## attempt 3回収後の次の作業（限定）

標準build/DB Gateへの接続を確認済み。次は前節のCoordinator実DB検証結果にあるFixture修正だけを実施する。tests/integration/awop-05-10-r7-pairing-codes.test.ts 134行付近のrestoreGeneration.createがMigrationの既存Currentと衝突する。隔離Schema内のMigration済みCurrentをfindFirstOrThrow等で取得して利用し、固定NOWより後にactivatedAtが設定される問題も避ける。不要な新規Currentを作成しない。実装APIやCI設定の再改修・追加Test・成功済み型検査全体の再実行は不要。Coordinatorが専用DBで同じ対象1件を再実行する。

## 最終局所受入Evidence

Coordinatorが修正済みIntegrationを専用awop_testの隔離Schemaで実行し、1 passed / 0 failed / 0 skippedを確認。本人向けCode発行→Credential付き既存register→一回消費と二度目拒否が成立。型検査対象・必須DB Gate選別への接続、認証/CSRF/body拒否Unit 2件、対象Lintと差分検査成功を確認。最終全体回帰は親統合Snapshot/PR CIが所有し、Staging未配置を局所APIの実装受入と混同しない。

## 完了ReportへのHandoff

Coordinator実DB検証は上記のとおり成功し、SQL件数確認で今回Schema残存0件も確認済み。部分成果Reportでは_acceptが実行できないため、既存差分とCoordinator Evidenceを確認しcompletedのReportを返すこと。Source修正、追加Test、型検査/DB/全体Testの再実行は不要。実DB成功はCoordinator実行として明記しWorkerが実行したと表現しない。
