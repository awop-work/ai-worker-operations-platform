# AWOP-05-07-C0-S1: Local Repository Identity・相対Path境界

- 状態：TODO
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
- `implementation-tasks/summaries/AWOP-05-07-C0-S1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Server Persistence、Schema／Migration、Task Worktree、symlink escape、Commit／Push／PR、`package.json`は変更しない。

## 受け入れ条件

- [ ] S0の許可済みRepositoryとlocal rootの正規化remoteが一致する
- [ ] 基準Branchの存在とRepository identity不一致をfail-closedで拒否する
- [ ] Serverへ渡すPathはRepository相対Pathだけとし、local絶対PathをError／Resultへ含めない
- [ ] 別Repository／別Project Bindingへ差し替えできない

## 検証

- [ ] Unit Test：remote正規化、相対Path、Binding判定
- [ ] Integration Test：Git identityと基準Branch確認
- [ ] remote差し替え、別Project Binding、絶対Path非開示の否定Test

## 実装メモ

S0のBindingを唯一のServer許可根拠とし、local rootをControl Serverへ送信しない。Ticket IDに依存するnpm commandは追加しない。
