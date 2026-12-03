# AWOP-04-03-R3: PR #18 D0／D1／D2 Integration Test収集Gate

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Test収集／必須CI Gate）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/10-deployment-and-quality.md` §18.2、§18.6
- 対応AC：AWOP-04-03の検証条件、20.1共通安全確認
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R2（実装修正）、AWOP-02-09-R1（共有CI設定の解放）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-03-R2、AWOP-02-09-R1

## 目的

PR #18のD0／D1／D2 Integration Testをcompiled test collectionとrequired CI Gateへ接続し、Test未収集・0件・Skipを成功として見逃さない状態にする。

## 修正判断

レビューでは、D0／D1／D2のIntegration Test 3ファイルが現行`tsconfig.control-plane-tests.json`のincludeに一致せず、Unit Testだけが実行されると指摘された。これは親TicketのMock Adapter／Integration検証を欠落させ、CIが0件・未収集を成功扱いするため必須修正である。ただし共有CI設定はAWOP-02-09-R1が現在所有しているため、R2のSource修正と同時に変更せず、R2とAWOP-02-09-R1の受入後にこのTicketをREADYへ昇格する。

## Write Scope

- `tsconfig.control-plane-tests.json`
- `.github/workflows/ci.yml`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-03-R3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Integration Test本体、Supervisor Source、DB Schema／Migration、API、UI、Runner／Protocol、親Ticket、既存Summary、`main`は変更しない。AWOP-02-09-R1の変更を上書きせず、共有設定の最終形へ最小差分で接続する。

## 対象

- [ ] D0／D1／D2 Integration Test 3ファイルがcompiled test collectionへ含まれる
- [ ] 必須CIで対象Testが0件／skipのまま成功しない
- [ ] PR #18の修正後HeadでTest collectionとrequired Gateを確認できる

## 対象外

- Supervisor／Worker Proposalの実装修正（AWOP-04-03-R2）
- AWOP-02-09-R1のCanonical Identity実装、既存CIの別Ticket変更
- Production Credential、外部DB、Migration、PR Merge、Force Push

## 受け入れ条件

- [ ] `tsconfig.control-plane-tests.json`がD0／D1／D2のIntegration Testを収集する
- [ ] `.github/workflows/ci.yml`のrequired Gateが対象Testを非Skipで実行し、0件またはskipを失敗として報告する
- [ ] 既存の専用Test Database／loopback設定と矛盾せず、変更後HeadのCIが成功する
- [ ] 変更対象設定の構文検査と`git diff --check`が成功する

## 検証

- [ ] TypeScript test build／collection count
- [ ] CI YAML・required Gate・zero-skip fail-closed検証
- [ ] PR #18の修正後Headに対するControl Plane CI
- [ ] `git diff --check`

## 実装メモ

R2が追加する3つの既存Integration Testを収集対象へ加えるだけに留め、Testのskip条件や仕様を緩めない。AWOP-02-09-R1の受入後に共有設定の差分を再確認してからDispatchする。
