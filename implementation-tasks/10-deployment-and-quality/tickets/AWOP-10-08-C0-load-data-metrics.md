# AWOP-10-08-C0: 公開ベータLoad Dataと計測

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-08
- 依存：AWOP-10-01、AWOP-13-07

## 目的

承認済み公開ベータ容量に合わせたUser、Project、Runner、Task、Map、Artifactデータを生成し、API、Heartbeat、Queue、DB、Disk、Memoryを計測する。

## 対象

- [ ] Test Dataを生成する
- [ ] 必須Resourceを計測する
- [ ] 承認済み容量／閾値を入力として扱う

## 受け入れ条件

- [ ] 数値要件を独断決定しない
- [ ] Runner起動だけで重い解析を始めない
- [ ] 容量判定に必要な観測値を取得できる

## 検証

- [ ] Load Test
