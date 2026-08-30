# AWOP-05-04-C0: LaunchAgent lifecycle

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.5、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：該当なし
- 親チケット：AWOP-05-04
- 依存：AWOP-05-03

## 目的

macOS Login時にB-06 Revision 1のUser scope・Version付きDirectory境界でRunnerをLaunchAgentとして起動し、Crash後も復旧できる最小Service lifecycleを実装する。

## 対象

- [ ] LaunchAgent plistを生成する
- [ ] plistの登録と解除を実装する
- [ ] Login時にRunnerを起動する
- [ ] Runner Crash後の再起動を実装する
- [ ] plist不正やExecutable不在を安全に失敗させる
- [ ] 登録・解除・再起動の実機Integration Testを作る
- [ ] System-wide installやroot実行へ逸脱せず、current Version切替後のLaunchAgent対象を検証する

## 対象外

- AVAILABLE／PAUSEDの状態Command
- Runner名、Owner表示Metadata
- Runner自動Update、Windows／Linux Service管理

## 受け入れ条件

- [ ] Browserを開かなくてもLogin後にRunnerが起動する
- [ ] Runner Crash後にLaunchAgent経由で再起動する
- [ ] plist不正や実行対象不在を明示的な失敗として扱う
- [ ] 登録解除後にLaunchAgentが残留しない
- [ ] User scope以外の登録を要求せず、未検証・未対応Versionの起動を成功扱いにしない

## 検証

- [ ] Unit Test：plist生成と設定値
- [ ] macOS Integration Test：登録、Login起動、Crash再起動、解除
- [ ] plist不正、Executable不在の否定Test

## 実装メモ

親チケットのLaunchAgent 4人日部分だけを担当する。B-06 Revision 1の配布形式とUser scope境界はAWOP-05-10に従い、この子チケットで独自のInstaller方式、自動Update、System-wide daemonを追加しない。
