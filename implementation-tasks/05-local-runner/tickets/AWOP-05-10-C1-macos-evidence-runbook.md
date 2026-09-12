# AWOP-05-10-C1: 実macOS EvidenceとRunbook

- 状態：BLOCKED
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-10-C0、B-06

## 目的

B-06 Revision 1で承認されたApple Silicon／macOS 26.x、固定VersionのNode.js 24 runtime、配布・検証手順を前提に、承認済みmacOS実機でLogin、切断、停止、再接続、OS Credential拒否を検証し、B-08判定材料とRunbookを残す。

## Start Gate（2026-09-08）

AWOP-05-10-C0、AWOP-05-03、AWOP-05-04、AWOP-05-09はDONEで、B-06 Revision 1を確認済み。C0のsynthetic distribution contractを前提に、C1は承認済み実macOSの試験EvidenceとRunbookだけを扱う。実Credential値、署名資材の取得・Import、AppleへのUpload／notarization送信、外部Service接続は行わず、必要な承認済みHostが利用できない場合は実測を捏造せず`RELEASE_BLOCKER`として報告する。

## Coordinator再確認（2026-09-10）

C0の受入済み契約と、RunnerHost／Runner／固定Node.js 24の配布組立結果を確認した。局所Runbook Test 5/5、対象ESLint、`git diff --check`は成功している。一方、承認済み署名・notarization済みVersion付きZIP、承認済みApple Silicon／macOS 26.x実機、承認済みControl Server Fixture、実OS Credential境界の試験前提は未提供である。候補Artifactは構造確認用の`SYNTHETIC_ONLY`またはnotarization未成立であり、成功Evidenceへ昇格させない。したがって、C1は真の外部前提待ちとして`BLOCKED`を維持し、前提が揃うまでDispatchしない。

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

## Write Scope

- `docs/dev/runner-distribution-evidence.md`（新規、実macOS試験の手順・Evidence記録・B-08判定材料。秘密値とローカル絶対Pathを含めない）
- `tests/integration/awop-05-10-c1-macos-evidence-runbook.test.ts`
- `implementation-tasks/summaries/AWOP-05-10-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0実装・`docs/dev/runner-distribution.md`・Package・共有tsconfig・他TicketのTest・Ticket状態・`implementation-tasks/README.md`・`implementation-tasks/EXECUTION_ORDER.md`は変更しない。実macOS実機での操作は、承認済みHostと無害なFixtureだけを使い、秘密情報・Credential値・Raw Log・ローカル絶対Pathを保存しない。追加Pathが必要になった場合は実装を広げず、理由とともにpartial ReportでCoordinatorへ返す。
