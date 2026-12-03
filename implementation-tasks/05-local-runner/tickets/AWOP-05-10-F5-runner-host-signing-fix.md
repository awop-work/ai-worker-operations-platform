# AWOP-05-10-F5: nested runner-host署名対象の配布Script修正

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（F4追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-F4
- 依存：AWOP-05-10-C0、AWOP-05-10-F3、AWOP-05-10-F4 attempt-01のApple検証結果、B-06
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`

## 目的

F4のApple notarizationで検出されたnested `runner-host`の署名漏れを、既存のRunner配布Scriptへ最小修正する。Runner App Bundle内のすべての実行対象がDeveloper ID署名、secure timestamp、hardened runtimeの対象になるようにし、F4の署名・notarization再試行を可能にする。

## 対象

- [x] `packaging/release.ts`の署名対象へ既存`dist/native/runner-host`のBundle内Pathを追加する
- [x] 既存の署名identity、`--options runtime`、`--timestamp`、既存の署名順序、Manifest、verify契約を維持する
- [x] 他のSource、Package、Workflow、entitlement、署名方式を変更せず、nested executableの署名漏れだけを解消する

## 対象外

- Apple notarization送信、stapling、外部Upload、Certificate／Private KeyのImport
- `AWOP-05-10-F4`のRelease Artifact生成、Host配布物、Control Server Fixture、実macOS Evidence
- Runnerの本番機能、Credential、Keychain、LaunchAgent、Protocol、Package、Lockfileの変更

## 受け入れ条件

- [x] `release:sign-notarize`の既存署名処理が`runner-host`を含む全実行対象を署名する
- [x] 署名対象の追加が既存のidentity／hardened runtime／timestamp契約を弱めず、App Bundle署名後の`codesign --verify --deep --strict`へつながる
- [x] F3 unsigned Artifactの生成・verify・`--require-signed`否定確認、およびF5変更後の署名対象静的確認が成功する
- [x] Typecheck、対象テストまたは配布Scriptの局所検証、`git diff --check`が成功する
- [x] 変更Pathが`packaging/release.ts`だけで、秘密値・Credential・Raw Log・ローカル絶対PathをReport／Summaryへ記録しない

## 検証

- [x] `packaging/release.ts`の署名対象一覧に`runner-host`が含まれることの静的検証
- [x] Runner Typecheck
- [x] 既存unsigned bundleの`release:verify`と`--require-signed`による否定確認
- [x] `git diff --check`と変更PathのScope確認

## Coordinator受入記録（2026-09-11）

F5 attempt-01のReport、Runner Worktreeの実差分、局所Validationを照合した。`packaging/release.ts`だけが変更され、`runner-host`のBundle内Pathが既存の`keychain`／`host`署名列へ追加されている。既存のDeveloper ID identity、`--options runtime`、`--timestamp`、Manifest更新、署名後verifyの契約は変更されていない。WorkerのTypecheck、unsigned `release:verify`、`--require-signed`否定確認、Scope確認、`git diff --check`に加え、Coordinatorの同じ差分とTypecheckを確認した。F5の担当範囲を受入し、状態はCoordinatorが`DONE`へ変更する。Apple notarizationと最終配布物生成はF4-R1の対象であり、本Ticketでは実行していない。

## Write Scope

- `packaging/release.ts`（nested `runner-host`を署名対象へ加える最小変更だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F5/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Runner Source、Native Source、Package、Workflow、Ticket、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、外部Host Repositoryは変更しない。署名・notarizationの実行はF4で行い、F5ではCredentialやApple外部Serviceへ接続しない。既存コードだけで安全に対象を追加できない場合は、推測でScopeを広げずCoordinatorへ返す。

## Coordinator dispatch context

- Runner Repository：`awop-runner`
- 対象Source：`packaging/release.ts`
- 後続：F5受入後にAWOP-05-10-F4を再Dispatchする
