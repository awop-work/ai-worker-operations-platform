# AWOP-05-10-F3: 固定Node.js 24 Runner配布物のローカル生成

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C1前提整備。親の標準工数外）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-10-C0、B-06

## 目的

既存のRunner配布組立契約を使い、Apple Silicon／macOS向けの固定Node.js 24.14.0 runtimeを同梱したunsigned配布物とchecksumをローカルで生成・検証し、C1の署名・notarization前提を具体化する。これは正式配布物や実macOS Evidenceの代替ではない。

## Write Scope

- `packaging/release.ts`（既存の配布組立・検証Scriptの実行対象。Source変更は禁止）

生成するZIP、checksum、展開Directory、Build生成物はGit管理外の作業用一時Directoryへ置き、仕様Repositoryの`implementation-tasks/runtime`へ保存しない。WorkerはSource、Package、Workflow、Ticket、Summary以外のRepositoryファイルを変更しない。

## 対象

- [x] 現在のRunner SourceをBuildし、固定Node.js `24.14.0`・`darwin/arm64`を実行時検査する
- [x] `awop-runner-<version>-darwin-arm64-unsigned.zip`とSHA-256 checksumを生成する
- [x] `RELEASE-MANIFEST.json`のVersion、Platform、Architecture、Node.js固定値、`signed: false`、`notarized: false`を検証する
- [x] C1へ渡せるArtifactの所在、checksum、適用範囲、未成立GateをSummaryへ記録する

## 対象外

- Source、Package、Lockfile、Workflow、Protocol依存、配布入口の変更
- Developer ID署名、証明書・Private Keyの参照またはImport、Apple notarization送信、stapling、配布物Upload
- 実Keychain、LaunchAgent永続登録、外部Service、実macOS受入試験、実OS Credential境界試験
- unsigned Artifactを正式Release、C1の成功Evidence、Production Runner `ENABLED`へ昇格すること

## 受け入れ条件

- [x] 固定Node.js `24.14.0`の`darwin/arm64` runtime検査に成功する。公式Archiveまたはchecksumを確認できない場合は成功扱いにせず、`NOT_MEASURED`として返す
- [x] unsigned ZIPとSHA-256 checksumが生成され、展開後も配布ManifestとRunner検証が一致する
- [x] Manifestがunsigned／notarized未成立を明示し、署名・notarization済みArtifactとして扱えない
- [x] 変更PathがWrite Scope内で、Source／Package／Workflowの変更がなく、秘密値・Credential・ローカル絶対PathをSummary／Reportへ記録しない

## 検証

- [x] Runnerの既存TypecheckまたはBuild
- [x] `packaging/release.ts`によるunsigned bundle生成・verify、ZIP checksum検証
- [x] Manifestの固定Version／Platform／Architecture／unsigned状態の否定確認
- [x] `git diff --check`と変更PathのScope確認

## Coordinator受入記録（2026-09-11）

attempt-03のReport、Runner Worktreeの実差分、Artifact検証結果を照合した。公式Node.js `24.14.0` `darwin/arm64` Archiveの固定SHA-256一致、Runner Build、unsigned ZIP生成、ZIP checksum、展開後`release:verify`、Manifestの固定値、同梱Node.jsの`v24.14.0`／`darwin/arm64`、`--require-signed`によるunsigned拒否、`git diff --check`を確認した。Artifact checksumは`784fb655f574e6bbcee0b66856abec2b66455ed0273611dbf61cfb09f23e13e8`である。

変更Pathはなく、既存F2 Fixtureの未追跡Pathだけが保持されていた。署名、notarization、正式Release昇格、外部Uploadは本Ticketの対象外で未実施である。F3の担当範囲を受入し、状態はCoordinatorが`DONE`へ変更する。

## 実装メモ

既存の`release:bundle`／`release:verify`と固定Node.js検査を再利用する。Node.js公式Archive、署名資材、notarization Credential、外部送信が利用できない場合は作業途中の成果を`partial`で返し、Sourceを変更して補完しない。正式な署名・notarization済みRunner ZIPは、利用者の明示承認と運用環境で別途用意する。

## Coordinator dispatch context

- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- 所有Repository：`awop-runner`
