# AWOP-04-08-D2: 内容Digestと同一性比較

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9、`requirements/13-decisions.md` A-14
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-08-D1
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/verification-snapshot/`（正規化済み内容入力、Digest規則、Snapshot内容比較。D0 Identity ContractとD1 Binding／Repositoryは変更しない）
- `tests/unit/awop-04-08-d2-content-digest-comparison.test.ts`

上記Pathだけを変更する。Git Command、Worktree読取、Commit／Remote操作、Map更新、Snapshot永続化、Finalizer動作は含めない。比較する入力とSnapshot IDの対応を追跡可能にし、汎用Content Addressable Storageは追加しない。

## 目的

Worktree内容を比較する正規化入力とDigest規則を定義し、CommitやSquash／Cherry-pick後の内容同一性を判定可能にする。

## 対象

- [x] Worktree内容の正規化入力を定義する
- [x] Digest規則を実装する
- [x] Squash／Cherry-pick後の比較入力を定義する
- [x] 同一入力の決定性を検証する

## 受け入れ条件

- [x] 同じ内容入力は同じ比較結果になる
- [x] Commit SHA一致だけを内容一致の根拠にしない
- [x] 比較対象を明示的に追跡できる

## 検証

- [x] Digest／正規化Unit Test

## Coordinator開始確認（2026-09-16）

D0とD1は受入済み。要件7.6〜7.7、7.9およびA-14が求める検証済み内容と後続Commit／Remote内容の比較に対し、D2は正規化入力とDigest比較の純粋なWorkflow契約・Unit Testだけを担当する。Git／Worktree操作、永続化、FinalizerはWrite Scope外。依存、Repository所有先、Unit Test Gateを確認し、READYへ進める。

AWOP-04-08-D2を2026-09-16にREADY化し、worker-1へ`none`／`control-plane`でDispatchした（attempt-01）。

## Coordinator受入記録（2026-09-16）

attempt-01のReportを回収し、変更PathはWrite Scope内の`index.ts`、D2 content contract、専用Unit Testのみと確認した。ManifestはPath順に正規化され、Path・Git mode・各File Digestとcontent versionからSHA-256を計算する。比較ではSnapshot／Project／Repository／基準Commitを結び付け、比較結果へSnapshot ID、target kind、Commit SHA（ある場合）、期待／実際Digestを残す。Squash／Cherry-pick後にCommit SHAが変わっても同じ内容なら一致し、同じSHAでも内容Digestが異なれば不一致となる。

Coordinator検証：`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests:compiled`成功。D0／D1／D2専用Unit Test 19/19、D2対象3ファイルのESLint成功。Worker Reportの全体TypeScript検査と`git diff --check`も成功。ACとScopeを満たすためD2を受入する。
