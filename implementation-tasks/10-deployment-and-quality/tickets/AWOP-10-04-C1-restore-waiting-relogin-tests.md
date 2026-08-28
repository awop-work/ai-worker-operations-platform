# AWOP-10-04-C1: Restore後WAITING・再Login・障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-04
- 依存：AWOP-10-04-C0

## 目的

Restore後の実行中TaskをWAITINGへ移し、Browser再LoginとRunner再認証を要求しながら復元途中失敗を検証する。

## 対象

- [ ] 実行中TaskをWAITINGへ移す
- [ ] Browserへ再Loginを要求する
- [ ] 復元前Executionを自動再開しない
- [ ] Backup巻戻し／復元途中失敗を試験する

## 受け入れ条件

- [ ] 復元前認証で操作できない
- [ ] 旧Executionを自動再開しない
- [ ] 復元途中失敗を新世代成功扱いしない

## 検証

- [ ] Backup巻戻し／途中失敗Test
