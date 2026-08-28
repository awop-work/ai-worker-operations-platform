# AWOP-10-08: Load、Soak、2GB構成判定

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5
- 対応AC：Release Readiness
- 依存：AWOP-10-01、AWOP-13-07

## 目的

承認済み公開ベータ容量で、2GB VPS候補とRunnerの負荷が合格範囲に収まるか判断する。

## 対象

- [ ] User、Project、Runner、Task、Map、ArtifactのTest Dataを生成する
- [ ] API、Heartbeat、Queue、DB、Disk、Memoryを計測する
- [ ] Soak TestとVPS再起動後の整合性確認を行う

## 対象外

- 数値要件の独断決定
- 将来の大規模負荷を先取りした分散化

## 受け入れ条件

- [ ] 承認済み容量と閾値で結果を判定できる
- [ ] 2GBが不合格なら、4GBまたはQuota変更を比較して記録する
- [ ] Runner起動だけで重い解析を始めない

## 検証

- [ ] Load Test
- [ ] Soak Test
- [ ] 再起動とMemory圧迫のTest

## 実装メモ

容量不足をApplicationの複雑化で隠さず、まずVPS構成またはQuotaを見直す。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-08-C0](./AWOP-10-08-C0-load-data-metrics.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-08-C1](./AWOP-10-08-C1-soak-capacity-decision.md) | 4 | C0 | TODO |

合計8人日。C0→C1の順で進め、容量不足をApplication複雑化で隠さない。
