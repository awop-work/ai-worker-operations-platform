# AWOP-08-04-R3: PR #78 初期解析Runner bindingレビュー修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-C0、AWOP-08-04

## 目的

PR #78レビューHigh 1の、認可したRunnerとは異なる`runnerId`へ初期解析を委任できる不整合を、`requirements/08-maps.md` §13.7、`requirements/09-interface-and-artifacts.md` §16.4、AWOP-08-04 C0の契約へ一致させる。信頼済みRunner bindingを認可結果または同等のServer-owned decisionから導出し、入力Runner IDの取り替えを許可しない。

## Write Scope

- `src/control-server/analysis/initial-analysis.ts`（認可済みRunnerと委任先Runnerのbinding修正だけ）
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`（新規、Runner bindingの否定系と既存権限境界の回帰Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R3/`（新規Summaryのみ）

`src/control-server/persistence/**`、Prisma Schema／Migration、初期解析以外のMap／Draft実装、既存C0/C1 Ticket／Summary、`package.json`、共有tsconfig、Ticket statusは変更しない。Runner AのPrincipal／Repository bindingで認可し、入力だけRunner Bへ差し替えた場合にdelegateを呼ばない。委任権限をRepository READとDraft提出以外へ広げない。

## 対象

- Runner authorization decisionが返す信頼済みRunner IDを委任先へ結び付ける、または入力`runnerId`との完全一致をfail-closedで検証する
- Runner A認可＋Runner B指定を拒否し、`runnerDelegation.delegate()`を呼ばない
- Project Adminの明示開始、Repository登録だけでは自動開始しない契約、読取解析／Draft提出だけのcapabilityを維持する

## 受け入れ条件

- [x] 認可済みRunnerと委任先RunnerがServer-ownedなbindingで一致し、別Runnerへの差し替えを拒否する
- [x] Runner A認可＋Runner B指定の否定Testでdelegate未呼出しを確認する
- [x] 既存のProject Admin認可、Repository／Runner binding検証、読取解析・Draft提出capability、fail-closed挙動を回帰させない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] Runner bindingのFocused Unit Test
- [x] `npm run typecheck:web`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

- attempt-01のReport／Summaryと実差分を確認した。`initial-analysis.ts`と新規Focused TestはWrite Scope内で、Server-owned `runnerId`の欠落・不正・入力との差異をfail-closedにし、delegate未呼出しを確認している。
- 既存C0 Integration Testは3件中2件成功で、Runner authorization stubが`runnerId`を返さないためpositive pathだけが失敗した。これはR3の既存挙動回帰条件を未達とするため、R3を受け入れない。
- C0 Fixtureのみを更新する`AWOP-08-04-R3-F1`を別Ticketとして作成し、Fixture適合後にR3を再Dispatchして最終Validationを行う。

### Acceptance update

- R3 attempt-02のReport／Summaryを確認した。F1適合後のC0 Integration Testは3/3、Runner binding Focused Unit Testは4/4で成功し、`npm run typecheck:web`、対象ESLint、`git diff --check`も成功している。
- Runner A認可＋Runner B指定、Server-owned `runnerId`の欠落・不正をfail-closedで拒否し、delegate未呼出しであることを確認した。Project Admin認可とread-only capability境界も回帰していない。
- 受け入れ判定：完了。Ticketを`DONE`として`_accept`する。
