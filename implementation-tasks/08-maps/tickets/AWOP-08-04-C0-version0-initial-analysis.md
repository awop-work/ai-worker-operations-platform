# AWOP-08-04-C0: Map Version 0と明示初期解析

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.6から13.9
- 対応AC：AC-09
- 親チケット：AWOP-08-04
- 依存：AWOP-08-03、IP-02のProject Admin認可

## 目的

Project作成時の空Map Version 0と、Repository登録後の明示的な初期解析開始を実装する。

## 対象

- [ ] Repositoryなしの空Baseline Map Version 0を一度だけ作る
- [ ] Repositoryと基準Branch登録後も自動解析を開始しない
- [ ] Project Admin操作で初期解析を開始する
- [ ] 許可済み読取専用Runnerへ解析を委任する

## 受け入れ条件

- [ ] Version 0を重複作成しない
- [ ] Repository登録だけで重い解析を開始しない
- [ ] 委任Runnerの権限を読取解析とDraft提出に限定する

## 検証

- [ ] Version 0と解析開始のIntegration Test
