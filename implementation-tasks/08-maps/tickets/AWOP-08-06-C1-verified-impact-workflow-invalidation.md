# AWOP-08-06-C1: VERIFIED Impact接続と無効化

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.10、13.11
- 対応AC：AC-02、AC-12、AC-15
- 親チケット：AWOP-08-06
- 依存：AWOP-08-06-C0、IP-04のVerifierと検証Snapshot

## 目的

Verifier SnapshotへVERIFIED Impactを結び、Contract・Code・Impact変更時に無効化し、Remote統合前はBASELINEへ進めない。

## 対象

- [ ] SnapshotにVERIFIED Impactを結び付ける
- [ ] Contract、Code、Verified Impact変更時に無効化する
- [ ] Remote統合後だけBASELINE候補へ進める
- [ ] stale Contract、変更後Snapshot、Local mergeのみを拒否する

## 受け入れ条件

- [ ] 検証後変更でVERIFIEDを無効化する
- [ ] Local Branch統合だけでBASELINEにしない
- [ ] Snapshot／Evidence／Node参照の整合を保つ

## 検証

- [ ] Workflow／DB Integration Test
