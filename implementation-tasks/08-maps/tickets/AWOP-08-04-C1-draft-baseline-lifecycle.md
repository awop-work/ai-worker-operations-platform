# AWOP-08-04-C1: Baseline Draft lifecycleと確定

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.6から13.9
- 対応AC：AC-09
- 親チケット：AWOP-08-04
- 依存：AWOP-08-04-C0

## 目的

Baseline Map Draftの保存・修正・提出とProject AdminによるVersion付き確定を競合安全に管理する。

## 対象

- [ ] Baseline Map Draftの保存、修正、提出を実装する
- [ ] Project AdminだけがBaseline確定できるようにする
- [ ] 操作者、変更前後、理由、日時、Versionを履歴化する
- [ ] 同時編集とstale Draftを拒否する

## 受け入れ条件

- [ ] Draftを自動でBaselineへ反映しない
- [ ] Member確定とstale Version確定を拒否する
- [ ] すべての修正と確定を履歴から追跡できる

## 検証

- [ ] Draft状態遷移と権限Unit Test
- [ ] 同時編集と確定のDB Integration Test
