# AWOP-08-02-C1: Git差分・増分解析

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.12
- 対応AC：AC-09
- 親チケット：AWOP-08-02
- 依存：AWOP-08-02-C0

## Write Scope

- `src/control-server/analysis/generic-analyzer.ts`
- `tests/unit/awop-08-02-generic-analyzer.test.ts`
- `tests/integration/awop-08-02-generic-analyzer.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-02-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Map Schema／Migration、Mapへの直接適用、言語／Framework／Schema固有Analyzer、C2の異常系網羅、Ticket statusは変更しない。C0のGit tree列挙と安定順序を利用する。

## 目的

C0のGeneric Analyzerへ基準Commitとの差分を追加し、追加・変更・削除・renameを区別して初期解析と増分解析を切り替えられるようにする。

## 対象

- [x] 基準Commitとの差分取得を実装する
- [x] 追加、変更、削除、renameを分類する
- [x] 初期解析と増分解析の入力を切り替える
- [x] 増分解析では指定差分だけを対象にする
- [x] Git treeと差分結果をC0の安定順序へ統合する

## 対象外

- binary、submodule、読取不能File等の異常系網羅
- 言語／Framework／Schema固有Analyzer
- Mapへの直接適用

## 受け入れ条件

- [x] 追加、変更、削除、renameを区別した変更案を作れる
- [x] 初期解析ではRepository全体、増分解析では指定差分だけを対象にできる
- [x] 同じRepositoryと基準Commitへ同じ差分結果を返す

## 検証

- [x] Unit Test：差分分類、rename、安定順序
- [x] local Git fixtureでの初期／増分解析Integration Test

## 実装メモ

Git差分の事実をFile単位で返すだけに限定し、意味上の変更分類は後続Analyzerへ残す。C2が異常系と決定性を仕上げる。

## レビュー再開記録

PR #65のレビューで、1MiBを超えるGit tree／diff出力が既定Buffer上限で失敗し得る指摘を受けた。C0のGit実行境界修正を前提に、C1では大容量tree／diffを含む初期／増分解析の回帰を追加し、変更案を失わず安定した順序で処理できることを確認する。

## 受入記録

CoordinatorがC1の実差分、Summary、Acceptance Criteria、局所Validationを確認した。12,000件の長いsymlink Pathでtree／diff出力がそれぞれ1MiBを超えるlocal Git fixtureを追加し、初期解析の全件保持、増分解析の全変更案保持、安定順序、SYMLINK分類を確認した。Integration 7件、Unit 6件、spikes TypeScript、対象PathのESLint、`git diff --check`が成功した。C0の有限64MiB Git stdout境界とBlob bounded prefix修正を前提にする。

## レビュー修正記録

PR #65の再レビューで、Gitの通常Fileからsymlink、symlinkから通常Fileなどの型変更（`T`）を`parseGitDiff()`が扱わず、合法な差分を`GENERIC_ANALYZER_GIT_TREE_INVALID`へ変換する欠落が指摘された。要件08 §13.2／§13.12に従い、`T`は変更案として保持し、対象Entryの形式を事実として分類する。対象Entryがsubmodule等の対応外形式なら、全体解析Errorではなく既存のunsupported形式／未確認事項として返す。過去Commit固定解析と現在Worktree変更の回帰はC0修正を引き継ぎ、増分解析でも同じ境界を確認する。

## レビュー修正受け入れ条件

- [x] 通常File↔symlink等のGit type change（`T`）を変更案として保持し、target Entryの形式と対応外形式を区別できる
- [x] `T`を含む差分で他の変更案を失わず、安定順序と初期／増分解析の範囲を維持する
- [x] 過去Commitを明示して解析した結果が現在WorktreeのPath変更に依存しないことを回帰Testで確認する

## レビュー修正検証

- [x] Unit／local Git Integrationで通常File↔symlinkのtype change、unsupported形式、過去Commitの解析を検証する
- [x] 対象Typecheck、対象Lint、`git diff --check`を実行する

## 再レビュー受入記録

Coordinatorがattempt-03の実差分、Summary、レビュー修正Acceptance Criteriaを確認した。`parseGitDiff()`はGitの`T` statusを`MODIFY`として保持し、target treeのmode／object ID／entryKindを変更案へ反映する。targetがsymlinkまたはsubmoduleの場合も変更案を失わず、既存のunsupported形式として記録する。Unit 7件、local Git Integration 10件、spikes TypeScript、対象ESLint、`git diff --check`が成功し、Integration Testでは通常File↔symlinkのtype change、他変更案の保持、dirty Worktreeを明示Commit解析へ混入させない境界を確認した。
