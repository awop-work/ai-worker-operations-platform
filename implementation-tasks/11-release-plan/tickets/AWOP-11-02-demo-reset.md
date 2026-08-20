# AWOP-11-02: Demo RepositoryとProject再生成

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.4
- 対応AC：AC-02、AC-09
- 依存：AWOP-08、AWOP-09

## 目的

TypeScript、Next.js、PrismaのDemoを毎回同じ初期状態から実行できるようにする。

## 対象

- [ ] Demo Repositoryの固定CommitとTest Dataを用意する
- [ ] Project、Member、Capability、Map初期状態を再生成する
- [ ] Demo後のRemote Branch、PR、Artifactを初期化する

## 対象外

- Demo専用のWorkflow分岐
- 本番Userデータの削除

## 受け入れ条件

- [ ] 別端末から同じ初期状態を再生成できる
- [ ] 前回DemoのTask、Branch、Mapが次回へ混入しない
- [ ] Demoが通常の基準機能だけを通る

## 検証

- [ ] 二回連続の初期化Test
- [ ] Repository Commit確認
- [ ] Map Version 0からの解析確認

## 実装メモ

領域12のFixtureを再利用し、Demo専用の初期化処理だけを追加する。本番データには接続しない。
