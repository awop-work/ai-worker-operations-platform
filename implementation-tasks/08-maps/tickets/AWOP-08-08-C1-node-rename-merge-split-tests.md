# AWOP-08-08-C1: Node rename・merge・split同一性試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.10、13.11
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-08
- 依存：AWOP-08-08-C0

## Write Scope

- `src/control-server/analysis/map-node-rename-merge-split.ts`（新規。C0のIdentity／lifecycle Contractを入力に、rename／delete／merge／split候補を副作用なく分類し、同一性不明・循環merge・RETIRED再利用・splitの自動確定を拒否するProposal境界だけ）
- `tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts`（候補分類と同一性不明・循環merge・RETIRED再利用・split拒否を確認する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-08-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`map-node-lifecycle.ts`、Map Schema／Migration、`map-constraints`、Map Change Set／Approval／Baseline永続化、Task／Task Impact、Generic／Incremental Analyzer、Remote統合、API／UI、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C1は候補の分類と自動適用可否を返す副作用のないDomain境界に限定し、Change Setの永続化、Approval／Human Gate、実Map更新、Nodeの物理削除は後続Ticketへ渡す。AIだけで同一性を確定しない。

## 目的

rename、delete、merge、split候補をChange Setとして扱い、同一性を確定できない場合は自動適用しない。

## 対象

- [x] 表示名、Path、Symbol変更時の継続判定入力を実装する
- [x] rename／delete／merge／split候補を生成する
- [x] 循環merge、retired再利用を拒否する

## 受け入れ条件

- [x] MERGED Nodeは有効な統合先を持つ
- [x] 同一性不明／splitを自動確定しない
- [x] AIだけでNode同一性を確定しない

## 検証

- [x] rename／merge／split否定Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-08-08-C0、AWOP-08-04、AWOP-08-07は`DONE`で、既存MapNode／MapVersionNode Contract、Identity継続、状態語彙、Task参照を利用できる。
- C1はrename／delete／merge／split候補の分類と否定境界だけを扱い、同一性不明・循環merge・RETIRED再利用・splitを自動確定しない。Approval／Change Set適用と永続化はAWOP-08-09以降へ渡す。
- C0の3ファイルとSchema／Migrationは変更せず、受入Testは機能を保証する最小Unit Testに限定する。

## Coordinator acceptance (2026-09-15)

- completed Reportを確認し、`_collect AWOP-08-08-C1`を実行した。実装差分は`src/control-server/analysis/map-node-rename-merge-split.ts`と`tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts`の2ファイルに限定され、C0のIdentity／lifecycle、Schema／Migration、Map Change Set永続化、API／UIは変更していない。
- Coordinator検証：対象Unit Test 4件、対象ESLint、`git diff --check`がpass。rename／delete／merge候補を分類し、同一性不明、循環merge、RETIRED再利用、splitの自動確定を拒否することを確認した。既存の全体typecheckは`conflict-review-trigger.ts`のScope外TS2554が残るが、C1対象ファイルのエラーではない。
- 追加の全体回帰Testや、機能保証に不要なTestは実行・追加していない。
