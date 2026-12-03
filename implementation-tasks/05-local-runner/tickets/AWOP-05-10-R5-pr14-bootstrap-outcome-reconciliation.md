# AWOP-05-10-R5: PR #14 bootstrap応答喪失時の所有権確認

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-F10、AWOP-05-10-R2
- 依存：AWOP-05-10-F10、AWOP-05-10-R2、AWOP-05-10-R4
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- PR：Runner PR #14
- Review snapshot：Head `c2e821f9dff5fc802897157bd031980132b1f5ae`、Base `ebe302c00d25d1dd489d35e1d5a208e53d4075f3`

## 目的

Runner PR #14のレビューで確認された、`launchctl bootstrap`がlaunchd側では成立した一方でRunner側が応答を受け取れない場合に、未登録と誤認してAttempt専用領域を削除し、残存Serviceを`ABSENT`かつcleanup成功として報告できる不備を修正する。登録未実行、登録失敗が確認済み、登録結果不明、このAttemptが所有する登録済みServiceを区別し、結果不明時は所有関係を確認できた場合だけ解除する。確認不能なら既存Serviceを変更せず、再確認に必要なAttempt領域を保持して`NOT_CONFIRMED`とする。

この指摘は新しい製品機能ではない。節8.2のUser LaunchAgent停止・uninstall境界、節8.7のAWOP所有Dataだけを対象にする削除境界、F10のcleanup確認、R2の曖昧なbootstrap結果に対するfail-closed条件を満たすための必須修正である。

## Review Evidence

- 対象コメント：Runner PR #14 `discussion_r3995851193`
- 対象Path：`tests/fixtures/awop-05-10-c1-macos-installation/index.ts`
- 再現条件：Attempt専用plistで`bootstrap`を呼び、launchd側は登録済みとする一方、Command結果をtimeout相当の`exitCode: null`として返す
- 現Headの結果：所有Flagが立たず、`unregister`と`confirmStopped`を実行せずにAttempt領域を削除し、Serviceが残存していても`CLEANED`／`launchAgent: ABSENT`を返せる
- 期待結果：Attempt所有を安全に確認できればそのServiceだけを解除する。確認できなければ`bootout`せず、Attempt領域を保持し、`CLEANUP_NOT_CONFIRMED`／`launchAgent: UNKNOWN`を返す

## Write Scope

- `tests/fixtures/awop-05-10-c1-macos-installation/index.ts`
- `tests/integration/awop-05-10-c1-macos-installation.test.ts`

`launch-agent.ts`、`installation-lifecycle.ts`、製品Runner起動経路、公開Contract、Credential／Keychain実装、配布物、署名設定、Package、Lockfile、CI、Protocol、Control Plane、Web、仕様・要件・Decisionは変更しない。公開契約側の変更が不可避と判明した場合はScopeを広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] LaunchAgent登録状態を、少なくとも登録未実行／登録失敗確認済み／登録結果不明／Attempt所有確認済みに分ける
- [x] `bootstrap`応答喪失後に固定Labelだけで所有を推測せず、Program、plist、Attempt専用Path等の一致を使って所有関係を確認する
- [x] Attempt所有を確認できたServiceだけを解除し、所有確認不能時は既存Serviceへ`bootout`を送らない
- [x] 所有確認不能時はAttempt領域を削除せず、cleanupを`NOT_CONFIRMED`として再確認可能な状態を保持する
- [x] 既存の同Label衝突、正常登録、uninstall、cleanup失敗の挙動を維持する

## 対象外

- LaunchAgentの公開契約、固定Label、User scope lifecycle、B-06対応環境の変更
- 実LaunchAgent、利用者HOME、実Credential、Git／SSH設定を使う再現
- 配布物の再生成、再署名、Apple notarization再送、公開Upload、Production接続
- PRへのコメント返信、Merge、Force Push

## 受け入れ条件

- [x] `bootstrap`がServiceを登録した後に応答を失っても、Service残存を`ABSENT`またはcleanup成功として報告しない
- [x] 応答喪失後にAttempt所有を確認できない場合、`bootout`は0件、cleanupは`NOT_CONFIRMED`、`launchAgent`は`UNKNOWN`、Attempt領域は保持される
- [x] 応答喪失後にAttempt所有を確認できる場合、このAttemptのServiceだけを解除して停止を確認してからcleanup成功にできる
- [x] 同Labelの既存Serviceによる確認済み衝突では、既存Serviceとprocessを維持し、`bootout`は0件のままである
- [x] 正常登録／uninstall／cleanup失敗の既存回帰を壊さず、外部接続・Credential・実OS作用を追加しない
- [x] 対象Typecheck、局所Integration Test、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck`
- [x] `rm -rf .test-dist && npx tsc -p tsconfig.test.json`（削除を伴わない隔離`outDir`で同等のcompileを確認）
- [x] `node --test .test-dist/tests/integration/awop-05-10-c1-macos-installation.test.js`（上記隔離`outDir`の同一Testを実行）
- [x] bootstrap成立後の応答喪失、所有確認可能／不能、既存Label衝突、正常cleanupの対象件数・失敗・skip確認
- [x] `git diff --check`
- [x] Repository全体のUnit／Integration／Buildは変更後PR #14の同一Head CIを親Acceptance Gateとして確認する

## Coordinator受入記録（2026-09-12）

- attempt-01はSynthetic分岐だけが`OUTCOME_UNKNOWN`を認識し、実`SystemLaunchctl`のtimeoutが`FAILED_CONFIRMED`へ落ちる不一致が残ったため受入せず、同Ticketを`IN_PROGRESS`のまま差し戻した。
- attempt-02で`SystemLaunchctl`自身がbootstrapの`exitCode: null`を記録し、Hostが`OUTCOME_UNKNOWN`へ遷移する実経路を確認した。所有確認不能時は`bootout` 0件、`NOT_CONFIRMED`、`launchAgent: UNKNOWN`、Attempt領域保持となる。
- Syntheticの所有一致時はAttempt専用のLabel、plist、Program Path一致を確認して対象Serviceだけを解除し、所有不一致時は既存Serviceを変更しない。既存Label衝突、正常lifecycle、cleanup失敗の回帰も維持している。
- 変更PathはWrite Scopeの2ファイルだけで、`npm run typecheck`、隔離出力先へのTest compile、対象Integration Test 10件（失敗0・skip 0）、`git diff --check`が成功した。
- Repository全体のUnit／Integration／Buildは、Runner PR #14更新後HeadのCIを親Ticket `AWOP-05-10`の最終Gateとして確認する。
- Runner PR #14 Head `fe992baca94d99e057c376886c0fcafd64e77fe4`のCI run `34688583916`が成功した。Unit 281件、AWOP-09-02専用1件、Integration 30件は失敗0・skip 0で、Typecheck、Build、unsigned配布検証も成功し、Merge状態`CLEAN`を確認した。

## Summary

CoordinatorはReport収集時に`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R5/`へ恒久Summaryを生成する。Workerは仕様Repositoryを変更しない。
