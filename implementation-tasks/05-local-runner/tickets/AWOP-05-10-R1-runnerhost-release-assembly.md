# AWOP-05-10-R1: RunnerHost配布Artifact組立と別PC引渡し

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（親の標準工数外の追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-10-C0、固定されたC0配布Manifest

## 目的

C0で固定した配布契約へ、承認済みの外部`RunnerHost.app`、RepositoryのRunner成果物、固定Node.js 24 runtimeを組み立て、別PCへ引き渡せるVersion付きZIPとRelease Record入力を作成する。署名・notarization・UploadはこのTicketでは実行せず、未成立時は成功扱いにしない。

## Start Gate（2026-09-08）

- AWOP-05-10-C0は`DONE`で、配布ManifestのPath、対応OS／CPU、Node.js major、署名・notarizationのfail-closed契約が受入済みである。
- 開発ValidationではSyntheticまたは一時Bundleを使えるが、正式Releaseへ昇格させない。実際のDeveloper ID identity、Apple notarization、外部Upload、実Credential、実Host操作は行わない。
- 外部HostのソースRepositoryを変更せず、入力Bundleを明示Pathから受け取る。入力が未提供または条件不成立でも、推測でHostを生成しない。

## 対象

- [x] `bin/awop-runner`、`RunnerHost.app`、`runtime/bin/node` のVersion付き配布レイアウトを組み立てる
- [x] Host Bundle、固定Node.js 24、Runner成果物、Version、checksumの入力整合を検証する
- [x] 署名、notarization、OS／CPU、Node.js major、必須Pathの不成立を`RELEASE_BLOCKER`／`DISABLED`へ倒す
- [x] 別PCへ渡すZIP、checksum、Release Record入力の作成手順を残す
- [x] ZIPを展開した別PCでC1 Runbookへ引き渡せるEvidence境界を記録する

## 対象外

- `AWOPSandboxHost`または他の外部Host Repositoryの変更
- RunnerHostの新規OS境界実装、Transport／Owner／Worktreeの未定義なProduction bootstrap
- Developer ID証明書・Private Keyの取得／Import
- Apple notarizationへの送信、配布物Upload、外部Service接続
- 実Keychain、LaunchAgent永続登録、別PCへの無確認変更
- AWOP-05-10-C1の実macOS Evidence、B-08実測、C1のRunbook変更

## 受け入れ条件

- [x] C0の正式Manifestと一致するVersion付き配布レイアウトを、明示入力から再現可能に組み立てられる
- [x] `RunnerHost.app`、同梱実行物、固定Node.js 24、Version、checksumのいずれかが欠ける場合に、ZIPをRelease成功扱いにしない
- [x] 署名・notarization結果を未実行または失敗から`success`へ昇格させず、Release Record入力へ安全な判定だけを記録する
- [x] 別PC側でchecksum、署名、notarization、OS／CPU、Node.js 24、User scopeを検証する手順があり、秘密情報・Credential・ローカル絶対Pathを含まない
- [x] Synthetic入力による成功／失敗／不足入力の局所Test、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] Runner artifact assemblyのUnit／Integration Test（成功、必須Path不足、Version／checksum不一致、署名／notarization未成立）
- [x] C0 Manifestとの契約整合確認
- [x] 別PC向けZIP構造とchecksumの展開検証
- [x] 対象Typecheck、対象Lint、`git diff --check`

## Coordinator受入記録（2026-09-08）

attempt-03のReport・Summaryと実差分を確認し、変更が本TicketのWrite Scope内であることを照合した。C0 Manifest再利用、明示入力による`RunnerHost.app`／`bin/awop-runner`／`runtime/bin/node`のdeterministic ZIP、checksum、Release Record、Synthetic／署名／notarizationのfail-closed判定、別PC引渡し手順とC1 Evidence境界を確認した。対象Typecheck、ESLint、Unit Test 5/5、Tracked／新規Pathの`git diff --check`が成功した。実署名・notarization・Upload・実macOS操作はTicket対象外／C1のEvidenceで扱う。R1を受入し、TicketをDONEとした。

## Write Scope

- `scripts/release/runner-artifact/`（新規、入力検証・配布レイアウト組立・Release Record入力生成。外部送信を含めない）
- `tests/unit/awop-05-10-r1-runner-artifact.test.ts`
- `docs/dev/runner-release-artifact.md`
- `implementation-tasks/summaries/AWOP-05-10-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/local-runner/distribution/`、`AWOP-05-10-C1`のRunbook／Test、外部Host Repository、Package設定、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。共有設定または追加Pathが必要な場合は実装を広げず、理由とともにpartial ReportでCoordinatorへ返す。
