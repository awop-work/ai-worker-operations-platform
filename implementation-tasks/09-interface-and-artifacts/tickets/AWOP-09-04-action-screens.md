# AWOP-09-04: Request、Approval、Gate、設定画面

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、`requirements/13-decisions.md` B-05、B-06
- 対応AC：AC-01、AC-06、AC-11、AC-13、AC-17、AC-19、AC-20、AC-22、20.1共通安全確認
- 依存：AWOP-02、AWOP-03、AWOP-07、AWOP-09-01

## 目的

Request作成、承認、Human Gate対応、RunnerとProject設定を権限に沿って操作できるようにする。

## 対象

- [ ] Request Chat、Task Contract確認、Approvalを実装する
- [ ] Human Gate Inbox、差し戻し、再提出、再エスカレーションを実装する
- [ ] Runner、Role、Repository、Provider設定を接続する
- [ ] B-06のRunner設定・CLI利用手順ページを正式配布入口として表示し、Version、対応環境、checksum、署名・notarization確認、install・更新・uninstall手順を一意に案内する

## 対象外

- Chat、Approval、GateのDomain状態遷移
- Project AdminによるGate担当者の強制変更

## 受け入れ条件

- [ ] 承認前RequestをRequester以外に表示しない
- [ ] Gateの現在承認者、判断材料、選択肢、履歴を表示する
- [ ] 権限と状態に合わない操作を送信前とServer側の両方で拒否する
- [ ] Runner設定画面からB-06の正式配布入口、対応環境、検証方法、User scope lifecycleを一意にたどれる

## 検証

- [ ] Role別UI Test
- [ ] 承認、差し戻し、再提出の画面結合Test
- [ ] 非公開Requestと招待前Projectの不可視性Test

## 実装メモ

共通Form抽象化は、現在の二画面以上で同じ入力規則を共有する場合だけ導入する。

## B-01反映

- B-01 Revision 1は`APPROVED`。Service表示名は`AWOP`、正式展開名は`AI Worker Operations Platform`とする。
- Landing、Login、認証後の画面は`https://awop.app/`の同一Origin配下のRouteで提供し、別Application subdomainを設けない。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## B-06 Revision 1反映

- Runner設定・CLI利用手順ページは`awop.app`と同一Originの正式な配布入口とし、現行Version、Apple Silicon／macOS 26.x対応、Version付きZIP、固定VersionのNode.js 24 runtime、SHA-256 checksum、Developer ID署名、Apple notarization確認、Download Linkを表示する。
- User scopeのinstall・手動更新・uninstallを案内し、Version付きDirectoryへの展開、current Versionの原子的切替、User LaunchAgent、Terminal Pairing、失敗時の旧Version・旧state保持を一意にたどれるようにする。
- 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗は成功表示せず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`へ留める。Private KeyやCredential、Local Path、Repositoryの削除対象外情報は画面へ出さない。

## B-05 Revision 1反映

- Project設定画面では自動Commit、自動Push、Draft PR自動作成を三つの独立したON／OFFとして扱う。通常Projectの初期値は三つともOFF、Demo Projectは三つともONと表示する。
- OFFでも操作を禁止せず、Task AssigneeがWebから自動実行と同じFinalizerを手動実行できることを示す。Snapshot照合、Operation ID、再送、Audit、安全停止は自動／手動で共通とする。
- 通常Projectで明示設定される前は自動Git書込みを開始せず、Commit完了後だけPush、Push完了後だけDraft PRを有効にする。後段だけをONにしても前段未完了を自動補完または迂回しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-04-C0](./AWOP-09-04-C0-request-contract-approval-ui.md) | 4 | AWOP-03、AWOP-09-01 | IN_PROGRESS |
| [AWOP-09-04-C1](./AWOP-09-04-C1-human-gate-ui.md) | 4 | AWOP-07、AWOP-09-01 | TODO |
| [AWOP-09-04-C2](./AWOP-09-04-C2-project-runner-settings-ui.md) | 4 | AWOP-02、AWOP-09-01 | TODO |

合計12人日。C0／C1／C2は共有UI規則を再利用するが、Domain状態機械を画面へ複製しない。

## Coordinator開始記録（2026-09-15）

- `AWOP-03`の正式Ticket群と`AWOP-09-01`が`DONE`であることを確認した。
- C0を`READY`化し、`none`／`web`でWorker-2へDispatchした。`AWOP-08-09-C0`のControl Plane作業とはRepositoryが分離されている。
- C0はRequest／Contract／Approval画面と既存Browser API Clientの接続、ACを保証する最小Testだけを対象とし、Control Plane／Protocol、Domain状態遷移、不要なSnapshot／E2E／全体回帰Testは対象外とした。

## C0 Integration Follow-up（2026-09-15）

- C0のWeb実装を受入確認した結果、既存Control PlaneのRequest詳細GETに承認前Contract VersionのRequester向け投影がなく、C0のContract確認ACを完了できないことを確認した。
- [AWOP-09-04-C0-I1](./AWOP-09-04-C0-I1-requester-contract-version-read-projection.md)をControl Plane所有の最小Integration Follow-upとして追加した。I1はC0の完了前提であり、C0のWeb差分を再実装しない。
- I1 attempt-01はRequester-only投影のUnit／関連Unit／Lint／DB validateを確認済みだが、専用DB Integrationが未取得のため`partial`収集とした。I1を再受入するまでC0と親の完了判定を進めない。
- I1 attempt-02は`local-test-db`のWorker Host環境プロファイル不足でCodex実行前に停止した。Host／Transportのretry可能な結果であり、I1、C0、親を`BLOCKED`へ変更しない。
- C1はAWOP-07、C2はAWOP-02の未完了範囲に依存するため、I1の開始によってC1／C2を前倒ししない。全子Ticketと親AcceptanceのEvidenceが揃うまで親は`IN_PROGRESS`とする。
