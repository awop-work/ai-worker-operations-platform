# AWOP-05-04-C0: LaunchAgent lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.5、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：該当なし
- 親チケット：AWOP-05-04
- 依存：AWOP-05-03-D0、AWOP-05-03-D1、AWOP-05-03-D2、AWOP-05-03-D2-R1、AWOP-05-03-D2-R2、AWOP-05-03-D2-R3、AWOP-05-03-D2-R4、AWOP-05-03-D2-R5、AWOP-05-03-D2-R6、B-06

## 目的

macOS Login時にB-06 Revision 1のUser scope・Version付きDirectory境界でRunnerをLaunchAgentとして起動し、Crash後も復旧できる最小Service lifecycleを実装する。

## Write Scope

- `src/local-runner/launch-agent.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/integration/awop-05-04-launchagent.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-04-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、Runner利用状態、Credential Store／Keychain、Transport／Session、配布物、Developer ID署名、notarization、外部Service、Package設定、Ticket statusは変更しない。実行単位はLaunchAgent lifecycleの契約と検証に限定する。

## 対象

- [x] LaunchAgent plistを生成する
- [x] plistの登録と解除を実装する
- [x] Login時にRunnerを起動する
- [x] Runner Crash後の再起動を実装する
- [x] plist不正やExecutable不在を安全に失敗させる
- [x] 登録・解除・再起動の実機Integration Testを作る
- [x] System-wide installやroot実行へ逸脱せず、current Version切替後のLaunchAgent対象を検証する

## 対象外

- AVAILABLE／PAUSEDの状態Command
- Runner名、Owner表示Metadata
- Runner自動Update、Windows／Linux Service管理

## 受け入れ条件

- [x] Browserを開かなくてもLogin後にRunnerが起動する
- [x] Runner Crash後にLaunchAgent経由で再起動する
- [x] plist不正や実行対象不在を明示的な失敗として扱う
- [x] 登録解除後にLaunchAgentが残留しない
- [x] User scope以外の登録を要求せず、未検証・未対応Versionの起動を成功扱いにしない

## 検証

- [x] Unit Test：plist生成と設定値
- [x] macOS Integration Test：登録、Login起動、Crash再起動、解除
- [x] plist不正、Executable不在の否定Test

## 実装メモ

親チケットのLaunchAgent 4人日部分だけを担当する。B-06 Revision 1の配布形式とUser scope境界はAWOP-05-10に従い、この子チケットで独自のInstaller方式、自動Update、System-wide daemonを追加しない。

## Coordinator開始ゲート（2026-09-02）

- AWOP-05-03-D0、D1、D2およびD2-R1〜R6は`DONE`で、LaunchAgentが参照するCredential／Runner境界の開発契約を利用できる。B-06も承認済みである。
- AWOP-05-03-D3は承認済み実macOS環境でのKeychain Release Evidence待ちであり、LaunchAgent lifecycleの開発依存ではない。D3の`BLOCKED`を理由にC0を停止しない。
- Developer ID署名、notarization、配布、実外部Service接続、永続的な利用者環境変更はこの開発AttemptのGateにしない。Unit／Integrationは安全なLocal Fixtureまたは一時User-scope相当のHarnessで、User scope・Version・失敗時安全停止を確認する。

## Coordinator受入記録（2026-09-02）

Worker-3のSummary（`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-04-C0/20260901T225341Z-worker-3.md`）、Write Scope内の実差分、受け入れ条件、局所ValidationをCoordinatorが照合した。Unit 10件、Integration 1件、Runner／SpikesのTypecheck・Build、対象Lint、`git diff --check`が成功している。B-06の開始ゲートに従い、実macOSへの永続登録、Developer ID署名、notarization、外部Service接続は本Ticketの開発受入条件に含めず、Local Fixture／一時User-scope相当HarnessのEvidenceで受入した。
