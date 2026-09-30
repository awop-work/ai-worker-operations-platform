# AWOP-09-21-C7: Runnerで手動指定PR／Commitと検証済み変更を照合する

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md`（04-workflow、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-runner`

## 目的

Runnerで手動指定PR／Commitと検証済み変更を照合する。

## Write Scope

- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] Task Assigneeが指定したRepository＋PR番号またはCommit SHAを取得・検証する
- [x] Remote基準Branch到達、検証済み変更との一致、Revertの有無を照合し、結果と不一致理由をEvidenceとして返す

## 対象外

- 別PR／Commitの自動発見、RemoteへのPush

## 受け入れ条件

- [x] 番号／SHAだけでは統合済みにしない
- [x] Squash／Cherry-pickの一致は検証し、不一致・別Repository・未到達・RevertではWAITINGを維持する
- [x] 候補の自動探索を追加しない

## 検証

- [x] 一時Git Repositoryで通常／Squash／Cherry-pick／Revert／不一致Test
- [x] GitHubへの実書込みなしの局所検証

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（attempt 1）

Reportを回収したが、次を修正・検証するまで受け入れない。

- 実`gh pr view --json`は`headRepository`を要求する一方、応答Parserの許可Fieldにそれがなく、PR番号の通常経路が失敗する。`gh`を起動する`PATH`とPrivate Repositoryの既存認証経路も含め、PR番号を指定した成功・失敗の局所Testを追加する。外部GitHubへの実接続は行わず、実行可能FileとFixture／Stubで確認する。
- `baseCommitSha..remoteCommitSha`の全差分を選択対象の差分と一致させる方式では、基準Branchへ無関係なCommitが加わった場合に正しいMerge／Squash／Cherry-pickも拒否する。無関係なCommitが前後にある成功例を一時Git Repositoryで確認し、選択した変更の統合を照合する。
- 選択したRepository IDの文字列比較だけでなく、実際のRemoteがTaskのRepository Bindingに一致することを確認する。信頼済みBinding入力が必要なら呼出側との境界を明示する。
- Commit `804917a`にはC7対象外の`src/initial-analysis/index.ts`削除、Repository BindingのError変更、関連Test変更が含まれ、Reportの変更Pathにもない。変更所有者を確認し、C7に必要な差分だけを残してReportを正確にする。他者の変更を消去しない。

## Coordinator Review（attempt 2）

Reportと実差分を回収した。通常／Squash／Cherry-pickの無関係Commitを含む成功例とPR応答の解析は確認できたが、次を修正するまで受け入れない。

- 実行環境の`gh`は`/opt/homebrew/bin/gh`だが、`GH_ENV.PATH`は`/usr/bin:/bin:/usr/sbin:/sbin`に固定され、通常のPR番号指定で`gh`を起動できない。Fixtureの絶対Path注入だけでなく、通常の実行可能File探索経路と既存認証を壊さないGit／GitHub読取経路を局所Testで確認する。Credential値をReportやLogへ出さない。
- 検証済み変更に削除Fileがあると、`contentManifest`は不存在Entryを捨て、`selectedPaths = targetContent.files.map(...)`も削除Pathを落とす。RemoteでそのFileが残存していても一致と誤認し得る。追加・変更・削除を含む変更集合を保持し、削除未反映の否定例を一時Git Repositoryで検証する。
- Attempt 1で指摘したCommit `804917a`のC7対象外差分がBranchに残る。所有者を確認し、他Ticketの作業を消さず、C7の成果とReportをScope通りに分離する。

## Coordinator Review（attempt 3）

Reportを回収した。実装中TaskにPR番号入力やPR作成を要求するものではない。C7は実装・検証後の例外的な手動統合照合を対象とする。削除未反映の否定例と通常`PATH`での`gh`起動Testは確認できた。残る確認事項は次の通り。

- `GIT_ENV`は`HOME`、`SSH_AUTH_SOCK`と既存Git認証経路を渡さず、Global/System Git設定も無効化するため、Private RepositoryのRemote基準Branchを取得できることが確認できない。Credential値のLog・Report出力やGitHub実接続を行わず、認証済みの読取Portを安全に受け取る構成と局所Testで、成功・認証失敗時のWAITINGを確認する。
- 基準Branchに未到達の候補をWAITINGにする否定例を一時Git Repositoryで明示的に確認する。
- Commit `804917a`はこのAttemptの変更Pathに含まれない既存Branch Commitとして保持し、所有者・別変更との関係をReportに記す。C7のPR引渡し時は別変更を混ぜない。既存Commitの削除・履歴改変は行わない。

## Coordinator Acceptance（attempt 4）

変更4ファイルを確認した。通常Merge、Squash、Cherry-pick、Revert、変更不一致、削除未反映、候補未到達、認証失敗の局所Testが通り、型検査とUnit Testも通過した。GitHubへの実書込みは行っていない。既存の別変更Commit `804917a`はC7の差分・Reportに含めず保持し、後続PR引渡しで分離する。環境依存のC6 Integration Test 2件の失敗はC7対象外として記録する。
