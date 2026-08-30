# AWOP-09-04-C2: Project・Runner設定画面

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、`requirements/13-decisions.md` B-05
- 対応AC：AC-06、AC-13、AC-19、AC-20
- 親チケット：AWOP-09-04
- 依存：AWOP-02、AWOP-09-01

## 目的

Runner、Role、Repository、Provider設定を既存Domain APIへ接続し、Roleと状態に沿って操作する。

## B-05 Revision 1反映

- Project設定画面では自動Commit、自動Push、Draft PR自動作成を独立したON／OFFとして表示し、通常Projectの初期値を三つともOFF、Demo Projectを三つともONとする。
- OFFでもTask AssigneeによるWebからの同じFinalizerの手動実行を可能にし、自動／手動のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する。
- 通常Projectで明示設定される前は自動Git書込みを開始せず、Commit完了後だけPush、Push完了後だけDraft PRを許可する。後段設定で前段未完了を自動補完または迂回しない。

## 対象

- [ ] Runner設定を接続する
- [ ] Role／Permission設定を接続する
- [ ] Repository／Provider設定を接続する
- [ ] 共通Form抽象化は同じ入力規則が二画面以上で共有される場合だけ導入する

## 受け入れ条件

- [ ] 権限と状態に合わない操作をClientとServer双方で拒否する
- [ ] 招待前Projectの存在を未参加Userへ表示しない
- [ ] 設定画面からDomain規則を迂回しない

## 検証

- [ ] Role別設定UI Test
