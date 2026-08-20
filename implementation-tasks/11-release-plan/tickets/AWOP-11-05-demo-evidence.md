# AWOP-11-05: Demo三回連続とEvidence

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：AC-02、Release Readiness
- 依存：AWOP-12、AWOP-11-02

## 目的

同じRelease CandidateでDemoが三回連続成功することをEvidence付きで確認する。

## 対象

- [ ] 各回の初期状態をAWOP-11-02で再生成する
- [ ] RequestからRemote統合、Map更新、DONEまで実行する
- [ ] Build、環境、開始時刻、結果、Evidenceを保存する

## 対象外

- 途中失敗を成功回数へ含めること
- 異なるBuildを混ぜること

## 受け入れ条件

- [ ] 三回が同一Release Candidateで連続成功する
- [ ] 失敗時は連続回数を0へ戻す
- [ ] 各回のTask、Commit、Map Versionを追跡できる

## 検証

- [ ] Demo実行三回
- [ ] Evidence完全性確認
- [ ] 途中失敗後のCount Reset確認

## 実装メモ

領域12のEvidence出力を再利用する。Demo用に同じ証跡を重複保存しない。
