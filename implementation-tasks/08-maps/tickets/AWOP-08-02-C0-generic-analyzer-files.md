# AWOP-08-02-C0: Generic Analyzer共通Interface・Directory/File解析

- 状態：READY
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.12
- 対応AC：AC-09
- 親チケット：AWOP-08-02
- 依存：AWOP-08-01、AWOP-05-07

## 目的

言語やFrameworkに依存しないAnalyzer共通Interfaceとversionを定義し、Repository root基準でDirectoryとFileを決定的に列挙する。

## 対象

- [ ] Analyzer共通Interfaceとversionを定義する
- [ ] Repository root基準のDirectory列挙を実装する
- [ ] Repository root基準のFile列挙を実装する
- [ ] 相対Pathを正規化する
- [ ] 基準Commit SHAとGit tree情報を取得する
- [ ] 安定した順序でDirectory／File変更案を生成する

## 対象外

- Git差分と増分解析
- 言語／Framework／Schema固有Analyzer
- Mapへの直接適用

## Write Scope

- `src/control-server/analysis/generic-analyzer.ts`
- `tests/unit/awop-08-02-generic-analyzer.test.ts`
- `tests/integration/awop-08-02-generic-analyzer.test.ts`
- `implementation-tasks/summaries/AWOP-08-02-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Map Schema／Migration、既存Map Domain制約、Git差分・増分解析、Package Script、Ticket statusは変更しない。必要な共通型とDirectory／File解析は同一のGeneric Analyzer Moduleへ集約する。

## 受け入れ条件

- [ ] 追加AnalyzerなしでDirectoryとFileの変更案を作れる
- [ ] 相対PathをRepository root基準で正規化する
- [ ] 同じ入力で安定した順序の結果を返す
- [ ] 基準CommitとGit tree情報を結果へ関連付けられる

## 検証

- [ ] Unit Test：Path正規化、Directory/File列挙、安定順序
- [ ] local Git fixtureでの初期解析Test

## 実装メモ

Generic AnalyzerはFile単位の事実だけを出し、Feature名やUse Caseを推測しない。C1がGit差分と増分解析を追加する。
