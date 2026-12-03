# AWOP-05-10-F11: C0 Standalone Runner統合補完

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C0移行補完）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C0
- 依存：AWOP-05-10-C0、AWOP-05-10-F3、AWOP-05-10-F5、AWOP-05-10-F10
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`

## 目的

物理Repository分離前に受入済みだったC0配布契約のうち、Standalone Runnerへ未統合の契約・Test・正式入口文書を現行Runnerへ補完する。移行用参照`origin/migrate/awop-05-10-distribution`と分離前Commit `4415466`をEvidenceとして比較し、F3〜F10で成立した現行のRelease／Installation実装を正本として、同じ責務を持つ二重実装を残さない。

## Write Scope

- `docs/dev/runner-distribution.md`（現行配布物と手順を案内する正式入口文書）
- `distribution/`（現行`packaging/release.ts`／`installation-lifecycle.ts`では満たせないC0契約が残る場合だけ）
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`（既存Testで不足する端から端の契約がある場合だけ）
- `tsconfig.json`（上記Source／Testを通常Targetへ含める最小変更だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F11/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`packaging/release.ts`、`installation-lifecycle.ts`、`launch-agent.ts`、`cli.ts`、F3〜F10のFixture／Test、Package、Lockfile、正式Ticket、領域README、`EXECUTION_ORDER.md`は変更しない。現行実装で契約を満たす場合は再実装せず、Testと文書から既存の正本を参照する。Write Scope追加が必要なら実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] 分離前C0成果と移行用Branchを現行RunnerのRelease／Installation実装へ照合し、未統合契約だけを補う
- [x] `docs/dev/runner-distribution.md`へ現行Version、Apple Silicon／macOS 26.x、固定Node.js 24.14.0、Version付きZIP、SHA-256、署名・notarization検証、User scope install／手動更新／uninstallを一意に記載する
- [x] 正式Download Linkは`awop.app`同一Originを使用し、Upload前またはchecksum未確定時に有効な公開Linkとして表示しない
- [x] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗を`DISABLED`／`RELEASE_BLOCKER`として扱う既存契約を維持する
- [x] F3〜F10の現行配布物、署名、実macOS lifecycle、Credential境界Evidenceを変更または重複実装しない

## 対象外

- Web RepositoryのRunner設定画面（AWOP-09-04-C2が所有）
- 配布物Upload、公開、GitHub Releases、Apple送信、署名・notarization再実行
- 自動Update、Windows／Linux、Production Runner有効化

## 受け入れ条件

- [x] Standalone Runnerの通常Typecheck／Test targetからC0配布契約を検証できる
- [x] 配布物検証とinstallation lifecycleに同じ責務の実装が二組存在しない
- [x] 正式入口文書が現行Artifact名`awop-runner-<version>-darwin-arm64.zip`と固定Node.js 24.14.0を使用し、分離前の旧Path／旧Artifact名を案内しない
- [x] 公開前はDownload Linkを無効状態とし、現行checksum、署名、notarizationのいずれかが未確定なら取得可能と表示しない
- [x] 既存F3〜F10 Testと局所Validationが回帰しない

## 検証

- [x] Runner TypecheckとTest Typecheck
- [x] C0配布契約の対象Unit／Integration Test
- [x] F3／F5／F10の関連Release・Installation Test
- [x] 重複責務、旧`src/local-runner`参照、旧Artifact名、秘密値・ローカル絶対Pathの非混入確認
- [x] `git diff --check`と変更PathのScope確認

## Coordinator検出記録（2026-09-12）

C1受入後に親AWOP-05-10の最終Snapshotを確認したところ、分離前Commit `4415466`に存在した`docs/dev/runner-distribution.md`とC0配布契約Source／Testが現行Runner `main`に存在しなかった。Runner側の`origin/migrate/awop-05-10-distribution`には配布契約SourceとUnit Testの移行Commitがあるが未統合で、正式入口文書と分離前Integration Testは含まれていない。

一方、現行RunnerにはF3〜F10で受入済みの`packaging/release.ts`、`installation-lifecycle.ts`、署名・notarization、実macOS Evidenceが存在する。旧成果をそのまま追加すると検証・lifecycle責務が重複する可能性があるため、移行Branchの機械的取込みは行わない。Workerが現行正本とC0契約を照合し、最小の不足だけを補完するまで親Ticketは`IN_PROGRESS`を維持する。

## Coordinator受入記録（2026-09-12）

attempt-01で分離前C0成果とRunner側移行用Branchを現行Sourceへ照合し、公開記録・Version付きZIP metadata、local state schema、正式入口文書、Unit／Integration Testを補完した。attempt-02では、現行署名・notarization済みArtifactのSHA-256 `574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`と検証済み状態、Upload未実施によるDownload Link `UPLOAD_PENDING`を文書へ明記した。

新規の`verifyRunnerPublicationZipMetadata`は公開記録、ZIP checksum、対応環境とfail-closed判定だけを所有し、展開後Bundleの署名・notarization検証は既存`npm run release:verify -- --require-signed`を正本としている。旧同名aliasを残さず、`packaging/release.ts`、`installation-lifecycle.ts`、F3〜F10 Sourceを変更していないため、配布作成・Bundle検証・installation lifecycleを二重実装していない。

Coordinatorは`npm run typecheck`、Test Typecheck、C0／F10／LaunchAgent／C1関連Test 37/37、旧Path／旧Artifact名／秘密値／ローカル絶対Pathの対象Scan、`git diff --check`を再実行して成功した。変更はF11 Write Scope内で、既存の他Ticket差分を保持しているため受入する。
