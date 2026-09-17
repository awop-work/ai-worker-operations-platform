# AWOP-09-04-C2: Project・Runner設定画面

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、`requirements/13-decisions.md` B-05、B-06
- 対応AC：AC-06、AC-13、AC-17、AC-19、AC-20、20.1共通安全確認
- 親チケット：AWOP-09-04
- 依存：AWOP-02、AWOP-09-01

## Write Scope

- `src/app/projects/[projectId]/settings/page.tsx`（Project／Runner設定画面のRouteだけ）
- `src/app/project-settings/`（Project設定の表示、既存API adapter、状態変換、CSSの新規Fileだけ）
- `src/app/runner-settings/`（Runner設定とB-06正式配布入口・導入手順表示の新規Fileだけ）
- `tests/project-settings/`（Role／Permissionと設定表示の最小UI／logic Testだけ）
- `tests/runner-settings/`（B-06の対応環境、配布物検証、User scope lifecycle表示の最小UI／logic Testだけ）

Control Plane API／Domain／認証・認可、DB／Schema／Migration、Protocol、Runner、既存のRequest／Contract／Approval／Dashboard画面、`src/browser/api-client.ts`、`package.json`、共有設定、既存Test、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Domain APIが未提供で接続できない場合は新しいEndpointや権限判定を追加せず、partial Reportで不足する境界を返す。B-06の実署名、notarization、配布物Upload、Keychain／LaunchAgent、外部Service接続は実行しない。

## 目的

Runner、Role、Repository、Provider設定を既存Domain APIへ接続し、B-06の正式配布入口とUser scope lifecycleを表示しながら、Roleと状態に沿って操作する。

## B-05 Revision 1反映

- Project設定画面では自動Commit、自動Push、Draft PR自動作成を独立したON／OFFとして表示し、通常Projectの初期値を三つともOFF、Demo Projectを三つともONとする。
- OFFでもTask AssigneeによるWebからの同じFinalizerの手動実行を可能にし、自動／手動のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する。
- 通常Projectで明示設定される前は自動Git書込みを開始せず、Commit完了後だけPush、Push完了後だけDraft PRを許可する。後段設定で前段未完了を自動補完または迂回しない。

## B-06 Revision 1反映

- Runner設定・CLI利用手順ページを`awop.app`と同一Originの正式配布入口として表示し、現行Version、Apple Silicon／macOS 26.x、Version付きZIP、固定VersionのNode.js 24 runtime、SHA-256 checksum、署名・notarization確認方法、Download Linkを案内する。
- User scopeのinstall・手動更新・uninstall、Version付きDirectory、current Version切替、User LaunchAgent、Terminal Pairing、失敗時の旧Version・旧state保持を案内し、Node.js事前導入・管理者権限・System-wide install・自動Updateを要求しない。
- 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗は成功表示せず、Private Key、Credential、Local Path、Repositoryの削除対象外情報を画面へ出さない。

## 対象

- [ ] Runner設定を接続する
- [ ] B-06配布・署名・対応環境・User scope lifecycleの説明をRunner設定画面へ接続する
- [ ] Role／Permission設定を接続する
- [ ] Repository／Provider設定を接続する
- [ ] 共通Form抽象化は同じ入力規則が二画面以上で共有される場合だけ導入する

## 受け入れ条件

- [ ] 権限と状態に合わない操作をClientとServer双方で拒否する
- [ ] 招待前Projectの存在を未参加Userへ表示しない
- [ ] B-06の対応環境、配布物検証、install・更新・uninstall手順を正式配布入口から一意にたどれる
- [ ] 設定画面からDomain規則を迂回しない

## 検証

- [ ] Role別設定UI Test

## Coordinator回収記録（2026-09-16）

- attempt-01のReportを確認し、Project／Runner設定画面、B-05／B-06表示、既存Dashboard／Role・Permission Read接続、fail-closed状態変換、focused Test 7/7、Typecheck、Lint、Build、`git diff --check`を回収した。変更Pathは本Ticketの10個のWrite Scope内に限定されている。
- Project設定、Repository／Provider設定、Runner配布Metadata／Downloadの既存Control Plane APIが未提供のため、WorkerはScope外のEndpointを追加せず`partial`とした。C2は`IN_PROGRESS`を維持し、該当API境界が正式に提供された後に未取得部分の再確認を行う。現時点でC2のPR提出・`DONE`受入は行わない。

## Coordinator親PR記録（2026-09-17）

- 親チケットごとに単一PRとする指示に従い、C2専用PRは作成しなかった。現行10ファイルのCommit `ca3f633`を09-04 Web Branchへfast-forward追加し、[PR #5](https://github.com/awop-work/awop-web/pull/5)をAWOP-09-04親のWeb側単一PRとして更新した。
- C2専用focused Testは7/7、Lint、`git diff --check`が成功した。一方、09-04 Branchに09-03 Dashboard Fileを混在させないため、C2 adapterの`../project-dashboard/project-dashboard-api` importは未解決のままで、Branch単独のTypecheck／Buildは未成功である。
- Project／Repository／Provider／Runner配布APIも未提供であり、C2は`partial`／`IN_PROGRESS`を維持する。PR作成は受入を意味せず、`_accept AWOP-09-04-C2`は実行しない。

## Coordinator親PR統合フォローアップ（2026-09-17）

- 親チケット単位のPRを09-04 Branchだけで成立させるため、現行C2 adapterが参照するAWOP-09-03所有の`project-dashboard` ModuleをC2成果へ持ち込まない。C2のWrite Scope内で、既存同一Origin Read APIのProject／Runner必要項目だけを読み取る独立adapterへ整理する。
- Dashboard画面のParser／表示、`src/browser/api-client.ts`、Control Plane API／Domain／認証・認可、Endpoint、Schema／Migrationは変更しない。既存APIが不足するRepository／Provider／配布Metadataは引き続きUnavailable／partialとする。
- この再整理は親PRのBranch整合と型検査／Buildの循環依存解消が目的であり、未提供APIを推測で補完するものではない。変更後もC2は`IN_PROGRESS`のまま、focused Test、Lint、Typecheck、Build、`git diff --check`を再確認する。

## Coordinator回収記録（2026-09-17、attempt-02）

- Worker-1のattempt-02 ReportをRuntime Rootから確認し、`_collect AWOP-09-04-C2`で`REVIEW / partial`として回収した。変更PathはProject／Runner設定UI、独立Read adapter、logic Testの10個で、TicketのWrite Scope内に限定されている。
- Report上は`npm run lint`、`npm run typecheck`、`npm run test`（2/2）、Project／Runner focused Test（7/7）、`npm run build`、`git diff --check`が成功した。09-03 Dashboard Moduleへのcross-feature importは独立adapterへ置換された。
- Project設定、Repository／Provider binding、Runner release metadata／Downloadの承認済みAPIが未提供で、実ブラウザ／認証API確認も未実施である。依存導入にはNode／npm engine・cache権限の制約があり、既存依存ツリーで検証された。未充足ACが残るためC2は`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。

## Coordinator親PR統合完了（2026-09-17）

- attempt-02のadapter差分を既存のAWOP-09-04 Web親PR #5へCommit `f32d067`として統合し、同じ09-04 BranchへPushした。C2専用PRは作成せず、09-03 Dashboard Fileや生成物も混在させていない。
- 親PR BranchでLint、Typecheck、全体Test 6/6、Project／Runner focused Test 7/7、Build（`/projects/[projectId]/settings`を含む）、`git diff --check`が成功し、[Web CI](https://github.com/awop-work/awop-web/pull/5)も成功した。
- 承認済みAPI不足と実ブラウザ／認証API確認未実施は解消していないため、C2は`IN_PROGRESS`を維持する。

## Coordinator Follow-up起票記録（2026-09-17、C2-I1）

- attempt-02の`partial` Reportと親PR差分を再確認し、C2のWrite Scope外にあるProject／Repository／Provider／Runner設定Read API不足を確認した。
- 既存Ticketの重複を避け、[AWOP-09-04-C2-I1](./AWOP-09-04-C2-I1-project-runner-settings-read-api.md)をControl Plane所有の正式Follow-upとして作成した。AWOP-02、AWOP-09-01、C2の既存adapterとScopeを確認し、共有Compositionは09-03-C0-I1／C1-I2へ残すため`READY`へ昇格する。
- C2-I1の受入までC2は`IN_PROGRESS`を維持し、既存APIを推測で補完しない。C2-I1の成果は親Control Plane PRへ統合し、C2-I1専用PRは作成しない。

## Coordinator回収記録（2026-09-17、C2-I1 attempt-01）

- C2-I1のReportを確認し、`_collect AWOP-09-04-C2-I1`で`REVIEW / partial`として回収した。Read-only Route／固定DTO／既存Read Port adapterと専用Testは成果として確認できたが、Process-owned Compositionへの接続と専用Integrationのskip解消が残っている。
- C2-I1のComposition接続は既存の`AWOP-09-04-C1-I2`へ集約する。C1-I2はAWOP-09-03-C0-I1の共有Composition Scopeと重なるため、09-03-I1が受入またはScope解放されるまで`BACKLOG`とする。C2と親は`IN_PROGRESS`を維持する。
