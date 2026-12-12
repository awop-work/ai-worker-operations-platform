# AWOP-05-01-R2: PR #77 Unit Test CI失敗追補

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（CI追補）
- 種別：CI失敗追補
- 親チケット：AWOP-05-01
- 対象PR：#77
- 依存：AWOP-05-01-P1、AWOP-05-01

## 目的

PR #77の最新Unit Test CI（run 522）で失敗した `detached daemon escape` のfixture-ready timeoutを切り分け、`requirements/05-local-runner.md` 節8.7、`requirements/12-acceptance-scenarios.md` AC-08、`decisions/0003-local-runner-safety-boundary.md` のProcess Group安全境界を維持した最小修正を行う。失敗がCI実行環境だけで再現しない場合は、再現不能であることと追加確認が必要な外部条件をSummaryへ記録する。

## Write Scope

- `tests/integration/awop-05-01-process-control/process-control.test.ts`（fixture起動待ちまたはCI再現性に直接対応する最小修正だけ）
- `scripts/spikes/awop-05-01-process-control/index.ts`（失敗原因がSpike実装にある場合の最小修正だけ）
- `.github/workflows/unit-test.yml`（原因がUnit Test CIの実行条件にある場合の最小修正だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-R2/`（新規Summaryのみ）

Conflict実装、AWOP-07-02の既存Source／Test、Local Runner本番経路、他のProcess／File／Network／Resource Spike、`package.json`、tsconfig群、既存Ticket／Summary、Ticket statusは変更しない。安全境界を弱めるためにdaemon escape検査、Process Group停止、既知descendantの残存判定、Release blocker判定を削除・緩和しない。失敗原因がWrite Scope外の場合は実装を広げずCoordinatorへ返す。

## 対象

- PR #77 head `d587d05` のrun 522 Unit Test失敗（`tests/integration/awop-05-01-process-control/process-control.test.ts`、`fixture-ready-timeout`）を、CIログと現行仕様・ADR・P1 Summaryに照合する
- 対象テスト単体とCI相当の生成・実行経路で再現性を確認し、原因がfixture、Spike、CI実行条件、または一時的Runner環境のいずれかを切り分ける
- 修正する場合は、起動完了を確実に観測しつつ安全な停止判定を維持し、同じ失敗を検出する回帰Testを残す

## 受け入れ条件

- [x] CI run 522の失敗原因、仕様整合、再現結果、または再現不能と追加確認条件がSummaryに残っている
- [x] 修正時、専用Process Group、SIGTERM猶予後のSIGKILL、既知descendantの残存時のRelease blockerを維持している（今回は再現不能のためコード修正なし）
- [x] 対象Process Control TestとCI相当の局所Validationが成功する。再現不能の場合は成功範囲と未確認の外部条件を明示する
- [x] PR #77のConflict実装のAcceptance Criteriaと既存挙動を変更していない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] 対象Process Control Integration Test（生成済みcompiled test）
- [x] 必要な場合の`npm run test`によるCI再現確認（全体実行では別領域13件が失敗したが、対象Testの失敗はなく、PR #77 Unit Test run 522の再実行は成功）
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

- Worker-1 attempt-02のReportとSummaryを確認し、run 522のfixture-ready-timeoutは現行環境で再現せず、対象Process Controlの安全境界を変更していないことを確認した。
- GitHub Actions run 522をPR #77 head `d587d05`で再実行し、Lint／Build／Typecheck／Unit Testがすべて成功した。
- `npm run test`の13件の失敗は対象外の既存Compiled Testであり、Process Control Testは失敗していない。Repository全体回帰の詳細はPR CIを正本とする。
- 受け入れ判定：完了。Ticketを`DONE`として`_accept`する。
