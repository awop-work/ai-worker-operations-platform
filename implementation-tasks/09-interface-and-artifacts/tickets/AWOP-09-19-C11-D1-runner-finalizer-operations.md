# AWOP-09-19-C11-D1: RunnerのGit Finalizer実行

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D0、AWOP-05-06、AWOP-05-07
- 所有Repository：`awop-runner`

## 目的

Task専用WorktreeでFinalizer ProtocolのCommit・Push・Draft PR要求を冪等かつ安全に実行する。

## Dispatch準備

AWOP-09-19-C11-D0、AWOP-05-06、AWOP-05-07がすべて`DONE`であり、Finalizer Protocol、Operation Journal、Task Worktreeの先行契約を利用できる。`awop-runner`は`codex/runner-architecture`の受入済みBase `16e025f877c4f11c12aa864db0ce925fe8289d50`でclean、Runnerに別のActive attemptはない。親Group BranchのRunner target `coordination/awop-09-19-ui-review-followup`へ切り替え、`none`／`runner`でDispatchする。

## Write Scope

- `src/finalizer/`
- `src/transport/`（Finalizer要求と結果の接続に必要な範囲）
- `tests/finalizer/`
- `tests/transport/`（Finalizer Protocol接続Testに必要な範囲）

## Coordinator Review

Attempt-01のcompleted Reportを回収して実差分を確認した。FinalizerはCommit前のWorktree観測値を比較するが、Process Adapterはその後`git add --all`してCommitし、渡された`expectedParentSha`を成功経路で照合していない。ステージ後の内容またはCommit treeが検証済み`contentDigest`と一致する確認もないため、観測からCommitまでにWorktree内容やHEADが変わると、検証Snapshot外の内容をCommitできる。さらに結果不明時の`locateCommitByContentDigest`はdigest引数を使わず、Commit messageと任意の親SHAだけを照合する。Snapshot／HEAD変化をCommit前に安全停止し、Commit treeを照合する経路とその否定系Testを追加するまで受入せず、`_request-changes AWOP-09-19-C11-D1`を実施する。TicketはIN_PROGRESS。

Attempt-02のcompleted Reportと差分を確認した。`git add --all`後の再検証は`observeWorktree`で作業ファイルをhashし、Git indexのステージ済みtreeを検証していない。indexだけが検証済みSnapshotと異なる状態でCommitが進むと、Commit後の`ls-tree`照合で不一致を検出しても、不一致内容のCommit自体はすでに作成されている。ステージ済みtreeがCommit前にSnapshotと一致することを確認し、index-only drift時にCommitを実行しない否定系Testが通るまで受入せず、`_request-changes AWOP-09-19-C11-D1`を再実施する。TicketはIN_PROGRESS。

Attempt-03のcompleted Reportと差分を確認した。staged treeの事前照合とindex-only driftの否定系Testは追加された。一方、`indexContentEntries`と`treeContentDigest`はいずれもGit tree entryのmodeをdigestに含めず、Worktree観測もmodeを含めないため、実行bit等のmodeだけが検証Snapshotから変わっても同じdigestとしてCommitできる。Worktree／staged index／Commit treeのdigestがGit modeを含む形で一致し、mode-only driftをCommit前に停止するTestが通るまで受入せず、`_request-changes AWOP-09-19-C11-D1`を再実施する。TicketはIN_PROGRESS。

Attempt-04のcompleted Reportと実差分を確認した。Worktree、staged index、Commit treeのcanonical digestへmode・path・object digestが含まれ、Worktree mode driftとstaged mode driftの双方をCommit前に拒否するFake Testを確認した。Commit結果不明時もexpected parent、message、Commit tree digestを照合し、Push前のRemote一致、Push後のSHA一致、Draft PRの順序とOperation Journal再送も既存テスト・実装で確認した。変更8ファイルはWrite Scope内で、外部Git／GitHub書込みはない。RunnerでTypecheck、Finalizer／Transport 16件、Integration 37件を実行して成功。ReportのUnit 307件も成功。8件がGroup Branch上の未追跡ファイルのため各ファイルを`git diff --no-index --check`で確認し、空白エラーなし。RunnerにLint script、Lint依存、Lint設定はないためLintは実行不能として記録する。受入条件を満たすため、`_accept AWOP-09-19-C11-D1`を実施する。

## 対象

- [x] 検証済みSnapshotとWorktreeの内容が一致する場合だけ、Operation Journalを通してCommitする
- [x] Commit結果と期待Remote Branchを照合し、Force PushせずにPushする
- [x] Push完了後だけGitHub CLI経由でDraft PRを作成し、自動Mergeは行わない
- [x] 同じOperation IDの再送を冪等に扱い、結果不明時はCommit・Remote・PRを照合して重複書込みを避ける
- [x] 認証失敗、想定外差分、Branch更新、Project／Repository／Task不一致では外部書込み前に安全停止する
- [x] RunnerのCredentialやProcess出力の秘密をControl Planeへ返さない

## 対象外

- Control PlaneのProject設定判定・Route・Audit保存、Web UI
- Force Push、自動Merge、実GitHubへのTest書込み

## 受け入れ条件

- [x] Finalizer操作がTask WorktreeとOperation Journalへ正しく束縛される
- [x] Commit→Push→Draft PRの順序と各段の失敗停止を維持する
- [x] Git／GitHub CLIをFake境界で検証し、Testが外部Remoteへ書き込まない

## 検証

- [x] Finalizer Unit／Integration Test、対象Typecheck、Lint（Runnerにscript／tooling／設定がなく実行不能）、`git diff --check`相当（未追跡8ファイルのno-index checkを実行）
