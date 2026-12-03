# AWOP-05-10-R2: PR #14 LaunchAgent所有境界・Integration CI修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PR #14レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-F10、AWOP-05-10-F11
- 依存：AWOP-05-10-F10、AWOP-05-10-F11
- 対象PR：awop-runner #14
- 対象Review：pullrequestreview-5185827388
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch／PR Head Branch：`coordination/awop-05-10-fixture`
- Review Base：`ebe302c00d25d1dd489d35e1d5a208e53d4075f3`
- Review Head：`8de3596da7d00f9db7fd49887799ba3fb67bd737`

## 目的

PR #14レビューで確認された、登録に成功していないAttemptが既存の同Label LaunchAgentへ`bootout`を送れる不備を解消する。また、AWOP-05-10で追加した通常実行可能なSynthetic／契約／否定系Integration TestをRunnerの必須CIへ接続し、対象0件または意図しないskipでGreenにならない状態にする。

## レビュー判定

- High指摘は必須修正。F10は既存LaunchAgent、利用者HOME、他Runnerを変更対象外とし、既存Label衝突を`RELEASE_BLOCKER`として非破壊に扱うことを要求する。Review Headでは`bootstrap`前にcleanup所有Flagを立てるため、登録失敗後のcleanupが既存Serviceを解除できる。
- Medium指摘は必須修正。F11はStandalone Runnerの通常Test targetからC0配布契約を検証することを要求し、Runner Repositoryの`AGENTS.md`は追加・変更したIntegration TestがCIで実行されることの確認を要求する。Review Headの必須CIはUnit Testだけを実行する。
- 実署名、notarization、実Keychain、実Credential、公開Upload、Production接続を通常CIへ追加する要求ではない。それらは既存の承認済みRelease／実機GateとEvidenceを維持する。

## Write Scope

- `tests/fixtures/awop-05-10-c1-macos-installation/index.ts`
- `tests/integration/awop-05-10-c1-macos-installation.test.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-10-c1-macos-evidence-runbook.test.ts`
- `tests/integration/awop-05-10-c1-macos-credential-host.test.ts`（通常CIと承認済み実機Gateの分離に必要な最小変更だけ）
- `tests/integration/awop-05-10-c1-realtime-runner.test.ts`（通常判定と実時計測の分離に必要な最小変更だけ）
- `tests/integration/awop-05-10-c1-runtime-adapter.test.ts`
- `package.json`
- `tsconfig.test.json`（Test収集境界の最小変更だけ）
- `.github/workflows/ci.yml`

`distribution/`、`packaging/`、`installation-lifecycle.ts`、`launch-agent.ts`、製品Runner起動経路、Credential／Keychain実装、配布物、署名設定、Lockfile、Protocol、正式Ticket、要件、仕様Repositoryは変更しない。新しい依存PackageやTicket ID固有のnpm scriptを追加しない。追加Pathが必要なら変更せず、必要Pathと理由を`partial` Reportで返す。

## 対象

- [x] cleanup所有権は、このAttemptが対象LaunchAgentの登録に成功したことを確認した後だけ成立させる
- [x] 同Labelの既存Serviceによる`bootstrap`失敗または未実行時に、既存Serviceへ`bootout`を送らず、既存の登録状態・processを維持する
- [x] `bootstrap`結果が曖昧な場合は、固定Labelだけで所有を推測せず、Program／plist／対象Path等がこのAttemptの専用領域と一致する場合だけcleanupする
- [x] AWOP-05-10の外部作用を伴わないSynthetic／契約／否定系Integration Testを通常の必須CIで実行する
- [x] 実署名、notarization、実Keychain、実Credential、公開Upload、Production接続を通常CIの前提にせず、既存の専用Gateと区別する

## 対象外

- 配布物の再生成、再署名、Apple notarization再送、公開Upload
- 利用者の実HOME、既存LaunchAgent、実Credential、Git／SSH設定への操作
- LaunchAgentの公開契約、固定Label、User scope lifecycle、B-06対応環境の変更
- Control Plane、Web、Protocol、仕様・要件・Decisionの変更
- PRへのコメント返信、Merge、Force Push

## 受け入れ条件

- [x] 同Labelの既存Serviceが存在する状態で登録が失敗しても、`bootout`呼出しが0件で既存Serviceとprocessが維持される
- [x] このAttemptが登録したServiceだけは成功・失敗cleanupで解除され、所有確認不能時は既存Serviceを変更せずfail-closedになる
- [x] Label衝突、bootstrap失敗、cleanup失敗、通常成功の回帰Testが、実OSの既存Serviceを操作せず成立する
- [x] AWOP-05-10の通常実行可能なIntegration Testが必須CIから実行され、対象0件、失敗、想定外skipではGateが成功しない
- [x] 実機／Release専用Testは通常CIと分離され、未承認の外部作用やCredential利用を行わない
- [x] 対象Typecheck、局所Test、CI構成確認、`git diff --check`が成功する

## 検証

- [x] F10 Installationの登録失敗・既存Service維持・成功cleanup Integration回帰
- [x] AWOP-05-10のCI実行対象一覧と、pass／fail／skip／対象件数の確認
- [x] Runner Typecheckと変更後Test target
- [x] 変更Pathの静的確認と`git diff --check`
- [x] Repository全体のUnit／Integration／Buildは変更後PR #14 CIの同一Headで確認する

## Coordinator受入記録（2026-09-12）

- Review Head `8de3596da7d00f9db7fd49887799ba3fb67bd737`からの差分を確認し、変更PathがWrite Scope内だけであることを確認した。
- 同Label衝突を既存Service・processが存在する状態として再現し、登録失敗後も`bootout`が0件、Serviceが`PRESENT`、processが1件のまま維持される回帰を確認した。所有Flagは`bootstrap`成功後だけ設定され、所有確認不能時は既存Serviceを変更しない。
- `npm run typecheck`、Unit Test 276件、Integration Test 26件、`git diff --check`が成功した。両Test targetとも失敗・skipは0件だった。
- CIはIntegration Testを独立実行し、対象0件・失敗・skipを成功扱いにしない。実Keychain／実署名／実時間測定は明示Opt-inの専用Gateとして通常CIから分離されている。
- PR #14の更新後Headに対するRepository全体CIは親Ticket `AWOP-05-10`の最終Gateとして別途確認する。
- Current main統合後Head `c2e821f9dff5fc802897157bd031980132b1f5ae`のPR #14 CI run `34685579003`が成功した。CI logでUnit 281件、AWOP-09-02専用1件、Integration 27件（失敗0・skip 0）、同Label衝突回帰、Build、unsigned配布検証の実行を確認した。

## Summary

CoordinatorはReport収集時に`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R2/`へ恒久Summaryを生成する。Workerは仕様Repositoryを変更しない。
