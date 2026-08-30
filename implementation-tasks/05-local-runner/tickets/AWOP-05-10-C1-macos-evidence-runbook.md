# AWOP-05-10-C1: 実macOS EvidenceとRunbook

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-10-C0、B-06

## 目的

B-06 Revision 1で承認されたApple Silicon／macOS 26.x、固定VersionのNode.js 24 runtime、配布・検証手順を前提に、承認済みmacOS実機でLogin、切断、停止、再接続、OS Credential拒否を検証し、B-08判定材料とRunbookを残す。

## 対象

- [ ] 対応macOS版でLogin、Crash、Network切断、再接続を試験する
- [ ] Runner設定・CLI利用手順ページを入口に、Version付きZIP、checksum、署名・notarization確認、User scope installを再現する
- [ ] 手動更新、migration失敗時の旧Version・旧state保持、安全停止、uninstallの非削除境界を確認する
- [ ] Heartbeat、Lease、停止猶予を実測する
- [ ] Keychain、Git credential helper/store、SSH agentの拒否を個別確認する
- [ ] Hostからchild processへのOS境界継承を確認する
- [ ] 未成立時はRELEASE_BLOCKERとRunner DISABLEDを記録する

## 対象外

- 許可先egress実接続Evidence
- 公開判定E2E

## 受け入れ条件

- [ ] Login後PAUSED、明示操作後だけAVAILABLEになる
- [ ] 対応macOS版で切断、強制停止、再接続試験が通る
- [ ] Credential拒否Evidenceに秘密値・ローカル絶対Pathを含めない
- [ ] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを成功扱いにしない
- [ ] B-08を維持／変更する根拠を実測付きで残す

## 検証

- [ ] 実macOS試験
- [ ] Credential境界拒否試験
