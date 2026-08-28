# AWOP-09-09-C2: Secret検査Queueと再送Integration

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C0、AWOP-09-09-C1、AWOP-05-05

## 目的

AWOP-05-05の軽量Queueを再利用し、同じ送信データについて検査、伏字、再検査、送信を順序付きで処理する。

## 対象

- [ ] Secret ScannerをAWOP-05-05の軽量Queueへ接続する
- [ ] 同一送信データの検査と送信順序を直列化する
- [ ] Queue上限とScanner異常時の再試行を扱う
- [ ] 必須Artifact待ちの工程を送信成功まで完了させない

## 対象外

- 新しい汎用Queue基盤
- Repository全体Scan

## 受け入れ条件

- [ ] 同じ送信データの検査、伏字、送信が順番に処理される
- [ ] Queue上限超過で未検査データを迂回送信しない
- [ ] 必須Artifactは検査済み送信成功まで完了扱いにならない

## 検証

- [ ] Queue上限、Scanner異常、再送のIntegration Test
