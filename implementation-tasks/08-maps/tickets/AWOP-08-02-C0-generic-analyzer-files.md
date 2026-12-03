# AWOP-08-02-C0: Generic Analyzer共通Interface・Directory/File解析

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.12
- 対応AC：AC-09
- 親チケット：AWOP-08-02
- 依存：AWOP-08-01、AWOP-05-07

## 目的

言語やFrameworkに依存しないAnalyzer共通Interfaceとversionを定義し、Repository root基準でDirectoryとFileを決定的に列挙する。

## 対象

- [x] Analyzer共通Interfaceとversionを定義する
- [x] Repository root基準のDirectory列挙を実装する
- [x] Repository root基準のFile列挙を実装する
- [x] 相対Pathを正規化する
- [x] 基準Commit SHAとGit tree情報を取得する
- [x] 安定した順序でDirectory／File変更案を生成する

## 対象外

- Git差分と増分解析
- 言語／Framework／Schema固有Analyzer
- Mapへの直接適用

## Write Scope

- `src/control-server/analysis/generic-analyzer.ts`
- `tests/unit/awop-08-02-generic-analyzer.test.ts`
- `tests/integration/awop-08-02-generic-analyzer.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-02-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Map Schema／Migration、既存Map Domain制約、Git差分・増分解析、Package Script、Ticket statusは変更しない。必要な共通型とDirectory／File解析は同一のGeneric Analyzer Moduleへ集約する。

## 受け入れ条件

- [x] 追加AnalyzerなしでDirectoryとFileの変更案を作れる
- [x] 相対PathをRepository root基準で正規化する
- [x] 同じ入力で安定した順序の結果を返す
- [x] 基準CommitとGit tree情報を結果へ関連付けられる

## 検証

- [x] Unit Test：Path正規化、Directory/File列挙、安定順序
- [x] local Git fixtureでの初期解析Test

## 実装メモ

Generic AnalyzerはFile単位の事実だけを出し、Feature名やUse Caseを推測しない。C1がGit差分と増分解析を追加する。

## 受入記録

CoordinatorがC0の実差分、Summary、Acceptance Criteria、局所Validationを確認した。Git tree／diffのstdoutには有限64MiBのBufferを設定し、Blobは`cat-file -s`でサイズを確認したうえで最大8KiBのbounded prefixだけを分類する。Unit 6件、local Git Integration 6件、変更Sourceのstrict TypeScript、spikes TypeScript、Web TypeScript、対象PathのESLint、`git diff --check`が成功した。C1の大容量tree／diff回帰はC1で継続する。

## レビュー修正記録

PR #65の再レビューで、通常Fileを多数含むRepositoryでFileごとにGit子Processを起動する実装、過去Commit解析時に現在Worktreeの状態を参照してしまう実装、Gitの型変更（`T`）を全体解析Errorへ変換する実装上の欠落が指摘された。要件08 §13.2／§13.12のFile単位の事実抽出と、基準Commitに対する決定的解析を満たすため、C0ではGit Objectの一括・有限読取りまたは同等の実用的な通常File大量回帰を追加し、解析対象Commitと現在Worktreeの状態を混同しない境界を修正する。`T`の差分分類と回帰はC1で続ける。

## レビュー修正受け入れ条件

- [x] 通常Fileを多数含む初期解析がFileごとの無制限なGit／Shell子Process起動に依存せず、Blob読取りを有限・実用的な境界で処理できる
- [x] 明示された過去Commitを解析するとき、現在Worktreeの同一Pathがsymlink、読取不能、または別形式へ変わっていても、Commit内のBlobを誤って`UNREADABLE_FILE`へ変換しない
- [x] 既存のSecret非開示、Path正規化、安定順序、bounded出力の条件を維持する

## レビュー修正検証

- [x] Unit／local Git Integrationで通常File大量入力の処理と過去Commit固定解析を検証する
- [x] 対象Typecheck、対象Lint、`git diff --check`を実行する

## 再レビュー受入記録

Coordinatorがattempt-05の実差分、Summary、レビュー修正Acceptance Criteriaを確認した。通常FileのBlob分類は`git cat-file --batch`へ集約され、重複Blob要求を除去し、先頭8KiBの分類と固定Statusだけを扱う有限ストリームになっている。明示Commitが現在Worktree `HEAD`と異なる場合はWorktree Pathの読取状態を参照しない。通常File 2,048件および過去Commitの同一Pathを現Worktreeでsymlinkへ変更した回帰を含むUnit／local Git Integration（6／9件）、変更Source strict TypeScript、spikes TypeScript、Web TypeScript、対象ESLint、`git diff --check`が成功した。C1のGit type change（`T`）分類は対象外として未変更である。
