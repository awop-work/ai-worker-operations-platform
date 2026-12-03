# AWOP-13-17: B-06 Runner配布・署名方針の承認反映

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/05-local-runner.md` 8.1・8.2・8.6、`requirements/11-release-plan.md` 19.1・19.3、`requirements/12-acceptance-scenarios.md` AC-17・20.1、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認、Decision管理簿整合Gate
- 依存：AWOP-13-04（DONE）、AWOP-13-16（DONE）、B-06 Revision 1の決定責任者・必須Review承認（2026-08-30T20:53:20Zに確認済み）

## 目的

B-06のmacOS Runner配布、対応環境、Code Signing、notarization、導入・更新・削除方針を承認済みDecisionとして要件、Decision管理簿、影響Ticketへ一貫して反映し、未署名・未検証のRunnerを公開ベータで配布または有効化しない。

## 承認済み方針

- 利用者向けの正式な配布入口は、`awop.app`と同一OriginにあるRunner設定・CLI利用手順ページとする。ページには現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、version付き配布物へのDownload Link、install・手動更新・uninstall手順を掲載する
- 初期配布形式は、Apple Silicon向けの署名・notarization済みRunner Host bundleと、RepositoryのNode.js engine条件を満たす固定VersionのNode.js 24 runtimeを含むversion付きZIPとする。利用者にNode.jsの事前導入を要求しない
- 初期対応環境はApple Silicon上のmacOS 26.xに限定する。Intel Mac、macOS 25以前、Windows、Linuxは対応済みと表示せず、別の実機EvidenceとDecision改訂なしに対象を広げない
- Runner Hostと同梱実行物はDeveloper ID Applicationで署名し、配布する各VersionをApple notarizationへ提出して成功を確認し、利用者が取得する配布物でGatekeeper検証可能な状態にする
- Code Signing証明書とPrivate Keyの管理者は運用担当とする。Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない
- installはUser scopeで行い、管理者権限やSystem-wide installを要求しない。Download、checksum・署名・notarization確認、AWOP所有のversion付きDirectoryへの展開、current Versionの原子的切替、User LaunchAgent登録、TerminalからのPairingを同じ手順で案内する
- 手動更新は同じ利用手順ページから新Versionを取得し、検証後にRunnerを停止、version付きDirectoryへ展開、local state migration、current Version切替、`PAUSED`で再起動する。失敗時は旧Versionと旧stateを保持して安全停止し、自動Updateや無確認の上書きを行わない
- uninstallは対象Runnerを停止し、User LaunchAgent、AWOP配布物、AWOP所有のlocal state、対象Runner Device Credentialを対象を確認して削除する。利用者のRepository、通常Worktree、Git／AI CLI Credential、他Runnerの状態は削除しない。Server側のRunner失効を確認できなければ利用可能状態として扱わず、Ownerによる削除・失効を要求する
- 署名証明書の取得・Import、Apple notarization、配布物Upload、実Keychain操作、LaunchAgent永続登録、実macOS試験、外部Service接続は本Decision反映では実行しない。各操作は後続Ticketで対象、送信Data、副作用を確認し、別途明示承認を得てから行う
- Installer、DMG／PKG、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は初期リリースに含めない

## Write Scope

- `requirements/05-local-runner.md`
- `requirements/11-release-plan.md`
- `requirements/12-acceptance-scenarios.md`
- `requirements/13-decisions.md`
- `docs/adr/0002-database-table-definitions.md`
- `docs/adr/0003-local-runner-safety-boundary.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-03-D0-keychain-item-contract.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-03-D3-real-macos-evidence.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-04.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-04-C0-launchagent-lifecycle.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-10.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-10-C0-distribution-signing.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-10-C1-macos-evidence-runbook.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-C2-project-runner-settings-ui.md`
- `implementation-tasks/13-decisions/ACTION-MATRICES.md`
- `implementation-tasks/13-decisions/QUALITY-DECISIONS.md`
- `implementation-tasks/13-decisions/TRACEABILITY.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-17/`

Workerは正式Ticket、Ticket状態、`implementation-tasks/EXECUTION_ORDER.md`、DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Package、配布物、画像、`.agents/`を変更しない。

## 対象

- [x] B-06をRevision 1の`APPROVED`へ変更し、最終決定値、承認記録、Decision Hash、承認履歴を同じ正規化値で記録する
- [x] Runner設定・CLI利用手順ページを正式な配布入口とし、version付きZIP、checksum、署名・notarization確認、導入・更新・削除手順を要件・未完了Ticket・決定表へ反映する
- [x] Node.js 24 runtime同梱、macOS 26.x／Apple Silicon限定、Developer ID Application署名、各Versionのnotarization、運用担当による証明書管理を一意に記録する
- [x] User scope install、LaunchAgent、Pairing、手動更新、uninstall、安全停止、Repository・他Credential非削除の境界を反映する
- [x] 外部Service接続、実署名、notarization送信、配布物Upload、実Keychain／LaunchAgent操作を行わず、後続Ticketの明示承認Gateとして残す
- [x] Summaryに反映Path、Decision Hash、Validation、既存Baseline失敗、B-07・B-08など意図して維持した未決定事項を記録する

## 対象外

- Product Source、Schema、Migration、Test、UI Component、Runner Host、CLI、配布Script、ZIP、署名、notarization、Uploadの実装または実行
- Apple Developer Program、証明書発行・Import、Apple notarization Service、外部Repository、GitHub Releases、CDNその他の外部Serviceへの接続・送信
- 実Keychain、実Credential、LaunchAgent永続登録、実macOS受入試験、利用者環境の変更
- Installer、DMG／PKG、Homebrew、自動Update、差分Update、Intel Mac、macOS 25以前、Windows、Linux対応
- OS sandbox／egress blockerの解除、B-07・B-08の決定、DONE Ticketと過去Summaryの歴史改変
- 正式Ticketの本文・状態・チェックボックスと`implementation-tasks/EXECUTION_ORDER.md`の更新

## 受け入れ条件

- [x] B-06が`APPROVED`で、Revision、責任者、必須Review、最終決定値、Decision Hash、最新承認履歴が一致する
- [x] 利用者がRunner設定・CLI利用手順ページだけを入口に、対応環境、配布Version、checksum、署名・notarization確認、install、手動更新、uninstallを一意にたどれる
- [x] 配布物がApple Silicon／macOS 26.x向けversion付きZIPで、署名・notarization済みRunner Host bundleと固定VersionのNode.js 24 runtimeを含む
- [x] 利用者のNode.js事前導入、管理者権限、System-wide install、自動Updateを要求しない
- [x] 証明書Private KeyをRepository、Control Server、配布物、Log、Audit、Summaryへ保存せず、運用担当のKeychainとOffline recovery copyだけで管理する
- [x] install・更新・uninstallがUser scopeに限定され、失敗時は安全停止し、Repository、通常Worktree、Git／AI CLI Credential、他Runnerを削除しない
- [x] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗を成功扱いにせず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`に保つ
- [x] B-07・B-08は`OPEN`を維持し、外部Resourceや時間値を本Decisionで決めない
- [x] 変更がWrite Scope内に限定され、正式Ticket、実行順、DONE Ticket、過去Summary、実装コード、配布物を変更していない

## 検証

- [x] `rg`で要件、Decision管理簿、未完了Ticket、決定表、ADRのB-06参照と配布入口・対応環境・署名境界を確認する
- [x] Decision Hashを既存Checkerの正規化規則で計算し、現在値と最新承認履歴が一致することを確認する
- [x] `npm run check:decisions`（既存Baseline失敗は本Ticket固有か切り分ける）
- [x] Ticket ID、依存、Traceability、見積もり、Write Scopeの整合確認
- [x] Secret、Credential、Private Key、絶対Path、外部URLの不適切な記録がないことを確認する
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-17
- Integration target：`codex/awop-13-13-b01-decision`
- Group Branch：`codex/awop-13-14-remove-work-area-capability`
- 所有者：Coordinator
- Base commit：`28b0484af41831f050666be2ea2fcef02d5d186e`
- Worktree：現在のDecision反映用Group Branch。受入済みAWOP-13-14〜13-16とCoordinator規約変更を保持する
- Child Task：AWOP-13-17、担当WorkerはDispatch時に決定
- Coordinator所有：本Ticket、`implementation-tasks/EXECUTION_ORDER.md`、受入チェックボックス、状態変更

## 実装メモ

B-06は運用担当が決定し、Local Runner実装担当とSecurity担当のReviewを、単独で開発を進める同一の開発責任者が完了した。役割は記録上分離し、人数を増やしたと解釈しない。

Workerは既存の受入済みDecision差分とCoordinator規約変更を削除、巻戻し、再構成せず、本TicketのWrite Scopeだけを追加変更する。正式Ticketと実行順はCoordinatorがEvidence確認後に更新する。

## Coordinator受入確認

- Worker Report、Summary、実差分、受け入れ条件、Write Scopeを照合し、Report記載の20変更PathとWorker実差分が一致することを確認した
- B-06の正規化Hashを既存Checkerの`buildDecisionHash`で再計算し、現在値と最新承認履歴が`sha256:df24e588fcb6c00af71e29cadf02ae6c722862b344fce4bd2d16b399afcd6b39`で一致することを確認した
- `npm run check:decisions`はRepository既存のTicket ID `AWOP-10-16`重複で失敗した。B-06固有のHash・状態・履歴・反映内容には不整合がない
- 署名、notarization、配布物Upload、Keychain・LaunchAgent操作、実macOS試験、外部Service接続は実行していない。これらは後続Ticketで対象と副作用を確認し、別途明示承認を得る
- `implementation-tasks/EXECUTION_ORDER.md`と本Ticketの更新はCoordinator所有の受入作業であり、Worker Write Scope違反には含めない
