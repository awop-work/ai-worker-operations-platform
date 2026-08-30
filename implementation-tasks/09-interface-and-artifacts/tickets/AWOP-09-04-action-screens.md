# AWOP-09-04: Request、Approval、Gate、設定画面

- 状態：TODO
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、`requirements/13-decisions.md` B-05
- 対応AC：AC-01、AC-06、AC-11、AC-13、AC-19、AC-20、AC-22
- 依存：AWOP-02、AWOP-03、AWOP-07、AWOP-09-01

## 目的

Request作成、承認、Human Gate対応、RunnerとProject設定を権限に沿って操作できるようにする。

## 対象

- [ ] Request Chat、Task Contract確認、Approvalを実装する
- [ ] Human Gate Inbox、差し戻し、再提出、再エスカレーションを実装する
- [ ] Runner、Role、Repository、Provider設定を接続する

## 対象外

- Chat、Approval、GateのDomain状態遷移
- Project AdminによるGate担当者の強制変更

## 受け入れ条件

- [ ] 承認前RequestをRequester以外に表示しない
- [ ] Gateの現在承認者、判断材料、選択肢、履歴を表示する
- [ ] 権限と状態に合わない操作を送信前とServer側の両方で拒否する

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

## B-05 Revision 1反映

- Project設定画面では自動Commit、自動Push、Draft PR自動作成を三つの独立したON／OFFとして扱う。通常Projectの初期値は三つともOFF、Demo Projectは三つともONと表示する。
- OFFでも操作を禁止せず、Task AssigneeがWebから自動実行と同じFinalizerを手動実行できることを示す。Snapshot照合、Operation ID、再送、Audit、安全停止は自動／手動で共通とする。
- 通常Projectで明示設定される前は自動Git書込みを開始せず、Commit完了後だけPush、Push完了後だけDraft PRを有効にする。後段だけをONにしても前段未完了を自動補完または迂回しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-04-C0](./AWOP-09-04-C0-request-contract-approval-ui.md) | 4 | AWOP-03、AWOP-09-01 | TODO |
| [AWOP-09-04-C1](./AWOP-09-04-C1-human-gate-ui.md) | 4 | AWOP-07、AWOP-09-01 | TODO |
| [AWOP-09-04-C2](./AWOP-09-04-C2-project-runner-settings-ui.md) | 4 | AWOP-02、AWOP-09-01 | TODO |

合計12人日。C0／C1／C2は共有UI規則を再利用するが、Domain状態機械を画面へ複製しない。
