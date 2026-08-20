# AWOP-12-02: 再現可能なE2E Fixture

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) 20
- 対応AC：AC-02、AC-03、AC-05、AC-09、AC-20
- 依存：AWOP-01、AWOP-02、AWOP-05

## 目的

複数User、Project、Runner、Repositoryを同じ初期状態へ再生成できるようにする。

## 対象

- [ ] User、Role、Capability、Task、GateのFixtureを作る
- [ ] Local Git RemoteとDemo Repositoryを固定する
- [ ] 実macOS RunnerとFake Runnerを切り替えられるようにする

## 対象外

- 本番データの利用
- Fixture専用のApplication分岐

## 受け入れ条件

- [ ] 各Testが前回実行の状態へ依存しない
- [ ] Project間参照を含む否定データを生成できる
- [ ] FixtureのSecretをRepositoryへ保存しない

## 検証

- [ ] 二回連続初期化Test
- [ ] Git CommitとMap Version確認
- [ ] Cleanup後の残存確認

## 実装メモ

必要な状態だけを作る小さなFixtureに分ける。実利用者のデータやCredentialは使わない。
