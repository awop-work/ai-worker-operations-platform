# AWOP-09-09: Secret検査、隔離、伏字、再送

- 状態：TODO
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 依存：AWOP-05-05、AWOP-09-08

## 目的

Control Serverへ送る全ArtifactをLocal Runnerで検査し、Secret候補や検査不能データの送信を止める。

## 対象

- [ ] 自動Artifactと手動添付を送信直前に検査する
- [ ] 検出または検査失敗したデータをRunner内へ隔離する
- [ ] 伏字後のPreview、再検査、再送を実装する

## 対象外

- Repository全体のScan
- Secretの自動失効や外部Vault連携

## 受け入れ条件

- [ ] 未検査、検出あり、検査失敗のデータをServerへ送らない
- [ ] AI Workerは継続できるが、必須Artifact待ちの工程は完了しない
- [ ] 同じ送信データの検査、伏字、送信を順番に処理する

## 検証

- [ ] 既知形式Secretの検出Test
- [ ] Scanner異常、Queue上限、再送のIntegration Test
- [ ] 伏字後PreviewのUI Test

## 実装メモ

実行枠とQueueはAWOP-05-05を再利用し、検査器を汎用Plugin基盤にしない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-09-C0](./AWOP-09-09-C0-secret-scan-quarantine.md) | 4 | AWOP-05-05、AWOP-09-08 | TODO |
| [AWOP-09-09-C1](./AWOP-09-09-C1-redaction-preview-rescan.md) | 4 | C0 | TODO |
| [AWOP-09-09-C2](./AWOP-09-09-C2-scan-queue-send-retry.md) | 4 | C0、C1、AWOP-05-05 | TODO |

合計12人日。C0→C1→C2の順で進め、AWOP-05-05の軽量Queueを再利用する。
