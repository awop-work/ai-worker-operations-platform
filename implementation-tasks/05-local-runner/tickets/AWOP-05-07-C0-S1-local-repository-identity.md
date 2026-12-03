# AWOP-05-07-C0-S1: Local Repository Identity・相対Path境界

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07-C0
- 依存：AWOP-05-07-C0-S0

## 目的

S0の許可済みRepository BindingとRunner Ownerが選択したlocal rootを照合し、Git Repository identity、基準Branch、Repository相対PathをTask実行前に固定する。

## Write Scope

- `src/local-runner/repository-identity.ts`
- `tests/unit/local-repository-identity.test.ts`
- `tests/integration/awop-05-07-git-identity.test.ts`
- `tsconfig.repository-remaining.json`のS1 Test登録部分だけ
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C0-S1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Server Persistence、Schema／Migration、Task Worktree、symlink escape、Commit／Push／PR、`package.json`は変更しない。

## 受け入れ条件

- [x] S0の許可済みRepositoryとlocal rootの正規化remoteが一致する
- [x] 基準Branchの存在とRepository identity不一致をfail-closedで拒否する
- [x] Serverへ渡すPathはRepository相対Pathだけとし、local絶対PathをError／Resultへ含めない
- [x] 別Repository／別Project Bindingへ差し替えできない

## 検証

- [x] Unit Test：remote正規化、相対Path、Binding判定
- [x] Integration Test：Git identityと基準Branch確認
- [x] remote差し替え、別Project Binding、絶対Path非開示の否定Test

## 実装メモ

S0のBindingを唯一のServer許可根拠とし、local rootをControl Serverへ送信しない。Ticket IDに依存するnpm commandは追加しない。

## Coordinator実行記録

- 開始Wave：W7
- Integration target：`main`（Dispatch前ref：`0f4a327`）
- Group Branch：`codex/awop-05-07-c0-s0`（S1開始前head：`537c10c`）
- 依存／Gate：S0はCoordinator受入済みで`DONE`。追加Decision Gateなし。
- Scope：S0のServer許可契約をRead Scopeとし、local Git identity、基準Branch、Repository相対Pathと局所Testだけを予約する。D1で凍結済みの`tsconfig.repository-remaining.json` D1登録部分は変更しない。
- 受入確認：実差分とACを照合し、S1 Unit／Git Integration Test 7件PASS、`git diff --check`成功をCoordinatorが確認した。attempt-01の`exec_error`は実装Blockerではなく、attempt-02のSummaryと同一差分で検証を完了した。
- 2026-08-31 UTC：PRレビューで、Git inspection用の最小allowlist環境がTypeScriptの`ProcessEnv`型契約を満たさず、Typecheck／Buildが失敗する指摘を受領した。allowlistを維持した型修正と最新HeadでのTypecheck／Build再検証をReview Follow-upとして再開する。
- 2026-08-31 UTC：`GIT_INSPECTION_ENV`を` satisfies NodeJS.ProcessEnv`で型検証する最小修正と、Runner／repository-remainingのTypecheck・Build、S1局所Test 7件、Lint、`git diff --check`成功を確認し、Review Follow-upを受入済みとする。
- 2026-08-31 UTC：PR #50のTypecheck CIで`npm run typecheck`を再現したところ、Web tsconfigの`NodeJS.ProcessEnv`契約で`NODE_ENV`必須エラーが発生したため、CI Follow-upとして再開する。allowlistを維持した最小修正とFull Typecheckの再検証を行う。
