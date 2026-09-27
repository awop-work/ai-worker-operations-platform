# AWOP-09-19-C5-R1: C5 Test compile修正

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C5
- 所有Repository：`awop-control-plane`

## Dispatch準備

受入済みAWOP-09-19-C5のControl Plane Test全体Compileで、`tests/unit/awop-09-19-c5-automation-settings-api.test.ts`の296行付近に`TS7006` implicit-anyが発生し、C13-I1の専用Integration TestがTest Typecheck／Build対象として生成されないことを確認した。既存C5 Testのcallback引数型を明示してTypecheck／Buildを復旧する。製品挙動は変更しない。Group Branchは`coordination/awop-09-19-ui-review-followup`。

## 目的

C5のUnit Testを含むControl Plane Test Typecheck／Buildを復旧し、後続Ticketの専用Integration Testを通常のTest境界で検証可能にする。

## Write Scope

- `tests/unit/awop-09-19-c5-automation-settings-api.test.ts`

## 対象

- [x] C5 Test callbackのimplicit-anyを正しい契約型で解消し、既存Assertionと実行時挙動を保つ
- [x] C5 TestのTypecheck／BuildとFocused Unit Testを通す

## 対象外

- [ ] Product source、API／DB Contract、他TicketのTest／Gate設定の変更
- [ ] C13-I1の専用DB Integration Testの実行

## 受け入れ条件

- [x] `npm run typecheck:control-plane-tests`が成功する
- [x] `npm run build:control-plane-tests`が成功し、C5 compiled Unit Test Artifactを生成する
- [x] C5 Focused Unit Test、Lint、`git diff --check`が成功する
- [x] 変更PathがこのTest 1ファイルだけで、Test内容・Runtime挙動に変更がない

## 検証

- [x] `npm run typecheck:control-plane-tests`
- [x] `npm run build:control-plane-tests`
- [x] C5 Focused Unit Test、Lint、`git diff --check`

## 実装メモ

既存の`createFinalizerProjectSettingsReadPort`の型契約を利用する。型assertionでエラーを隠さず、callback引数へ正しい入力型を与える。

## Coordinator Review

- attempt-01 Reportでは対象callbackの入力型明示、Control Plane Test Typecheck／Build、C5 Unit 5/5、Lint、`git diff --check`成功を確認した。通常CheckoutのGroup Branch HEAD `ddb0bb9`上では対象行が未変更であることも確認したため、修正が実際のBranchへ反映されるよう1-path local commitを依頼して再Dispatchする。Push・Mergeは行わない。
- attempt-02を回収し、Control Plane Group Branch `coordination/awop-09-19-ui-review-followup`のHEAD `a6fbab1acb3d337e6702648cb6149c3891c010eb`と親`ddb0bb9cc8c73822f1ae8a78d1728ecec9f1c287`を確認した。Commit差分はWrite Scope内のUnit Test 1 Pathだけで、callbackに`FinalizerProjectSettingsReadInput`型を付けて既存Repository契約に合わせている。ReportによりTest Typecheck／Build、C5 Focused Unit 5/5、Lint（エラーなし、既存warning 2件）、`git diff --check`成功を確認した。Runtime source／Assertionの挙動変更はなく、受け入れる。Push・Mergeは行わない。
