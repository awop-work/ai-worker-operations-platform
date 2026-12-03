# AWOP-05-07-C0: Repository Binding・Identity検証

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 依存：AWOP-05-02、AWOP-02-02、AWOP-02-07-D0

## 目的

Project登録RepositoryとRunner Ownerが許可したlocal rootを同一Bindingとして固定し、Task実行前にGit Repository identityと基準Branchを検証できるようにする。

## Write Scope

Coordinator統合予約として、受入済みS0の未Commit差分だけを保持する。S1 WorkerにはRead-onlyであり変更させない。

- `implementation-tasks/05-local-runner/tickets/AWOP-05-07-C0-S0-repository-runner-binding-store.md`
- `src/control-server/authorization/project-scope.ts`
- `src/control-server/persistence/repository-runner-binding.ts`
- `tests/integration/awop-05-07-repository-runner-binding.test.ts`
- `tests/unit/project-scope.test.ts`
- `tests/unit/repository-runner-binding.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C0-S0/`

`tsconfig.repository-remaining.json`のS0登録済み部分もRead-onlyとするが、同FileのS1 Test登録部分はS1 Ticketだけが変更する。

## 対象

- [x] Repository ID、正規化remote、基準Branch、local rootのBindingを定義する
- [x] Runner OwnerによるRepository単位の実行許可を保存・検証する
- [x] Git repository identityを正規化remoteと照合する
- [x] 基準Branchの存在と一致を確認する
- [x] 別Project Bindingや別Repository差し替えを拒否する
- [x] Serverへ送るPathをRepository相対Pathへ変換する境界を定義する

## 対象外

- Task専用Branch／Worktree lifecycle
- symlink escape等のWorktree内部安全試験
- Commit、Push、PR、Cancel時のRemote Branch削除

## 受け入れ条件

- [x] Project登録とRunner Owner許可の両方があるRepositoryだけを実行対象にできる
- [x] local PathのRepository identity不一致と基準Branch不一致を拒否する
- [x] 別ProjectのBindingを流用できない
- [x] Serverへ渡すPath境界がRepository相対Pathで定義される

## 検証

- [x] Unit Test：remote正規化、相対Path、Binding判定
- [x] Integration Test：Git identityと基準Branch確認
- [x] remote差し替え、別Project Bindingの否定Test

## 実装メモ

同じRepositoryのCloneが複数あってもRunner Ownerが選んだBindingをTaskへ固定する。C1がこのBindingからTask専用Worktreeを作る。

## 局所分割子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-05-07-C0-S0](./AWOP-05-07-C0-S0-repository-runner-binding-store.md) | 2 | AWOP-05-02、AWOP-02-02、AWOP-02-07-D0 | DONE |
| [AWOP-05-07-C0-S1](./AWOP-05-07-C0-S1-local-repository-identity.md) | 2 | S0 | DONE |

S0でServer側のRepository登録とRunner Owner許可を永続化・Read契約へ固定し、S1でlocal root、Git identity、基準Branch、Repository相対Pathを接続する。

## Coordinator受入記録

- S0はUnit 15件、専用DB Integration 3件、S1はUnit／Git Integration 7件をCoordinatorが確認した。
- S0／S1双方の実差分、Acceptance Criteria、`git diff --check`を確認し、C0のRepository Binding・Identity境界を完了とする。Repository全体回帰はPR CIへdeferする。
