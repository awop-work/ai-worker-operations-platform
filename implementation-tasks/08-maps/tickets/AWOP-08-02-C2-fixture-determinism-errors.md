# AWOP-08-02-C2: Fixture・決定性・異常系

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.12
- 対応AC：AC-09
- 親チケット：AWOP-08-02
- 依存：AWOP-08-02-C0、AWOP-08-02-C1

## Write Scope

- `src/control-server/analysis/generic-analyzer.ts`
- `tests/unit/awop-08-02-generic-analyzer.test.ts`
- `tests/integration/awop-08-02-generic-analyzer.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-02-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Map Schema／Migration、Mapへの直接適用、言語／Framework／Schema固有Analyzer、Ticket statusは変更しない。C0／C1のGit tree・差分境界を利用し、異常系と決定性の横断検証に限定する。

## 目的

C0/C1のGeneric Analyzerをlocal Git fixtureで横断検証し、binary、submodule、symlink、読取不能Fileや壊れたRepositoryを結果または未確認事項として決定的に扱う。

## 対象

- [x] 解析範囲、未確認事項、対応外形式を結果へ記録する
- [x] binary、submodule、symlink、読取不能Fileを区別する
- [x] 壊れたRepositoryと存在しないCommitを明示Errorとして扱う
- [x] 同じ入力に対する決定的な出力をfixtureで検証する
- [x] 初期解析と増分解析のfixtureを整備する
- [x] renameを含む代表差分fixtureを整備する

## 対象外

- 言語／Framework／Schema固有Analyzer
- Feature名、Use Case、API契約の自動確定
- Mapへの直接適用

## 受け入れ条件

- [x] binary、submodule、読取不能Fileを結果または未確認事項として区別する
- [x] 壊れたRepositoryと存在しないCommitを安全に失敗させる
- [x] 同じRepositoryと基準Commitへ同じ解析結果を返す
- [x] 初期／増分解析をfixtureで再現できる

## 検証

- [x] local Git fixture Integration Test
- [x] binary、submodule、symlink、読取不能File、壊れたRepository、存在しないCommitの否定Test
- [x] 決定性Test

## 実装メモ

異常系は未確認事項として保持できるものと解析不能Errorを分け、曖昧なFileを意味推測で補完しない。
