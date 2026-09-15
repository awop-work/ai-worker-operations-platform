# AWOP-04-08-D0: 検証Snapshot Identity Contract

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9、`requirements/13-decisions.md` A-14
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-06、AWOP-04-07、AWOP-03-05
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/verification-snapshot/`（新規。Repository、基準Commit、Task Contract Version、検証対象内容識別子、参照Identity、Snapshot IDの契約だけ）
- `tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts`

上記Pathだけを変更する。永続化、Prisma Schema／Migration、Validation／Evaluator結果との結合、Verified Impact接続、内容Digest、無効化、Finalizer実行は後続Ticketに残す。既存のAWOP-04-06／04-07 Contract、共有設定、他Ticket、親Ticket、Ticket状態は変更しない。専用Snapshot Contract Unit Testを実行し、汎用Content Addressable Storageは追加しない。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06+AWOP-04-07+AWOP-04-08`
- Integration target：`awop-control-plane:main`（Group Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-08-D0`。D0受入後にD1へ進む
- 並行境界：Identity Contractと専用Unit Testのみ。既存Validation／Evaluator、Explore、Task State、Persistence、Map、Finalizerの変更を含めない

## Coordinator開始確認（2026-09-15）

依存のAWOP-04-06／AWOP-04-07は各親Ticketの受入記録をTicket PR #139／#140で確認し、Runtime PR #37／#38のCIも成功を確認した。両PRは未マージのため、実装時は既存のGroup Worktreeにある依存成果を保持する。AWOP-03-05はDONE。D0の受入Gateは専用Snapshot Contract Unit Testとする。

## 目的

検証SnapshotのRepository、基準Commit、Contract Version、内容識別子と参照Identityを固定する。

## 対象

- [x] Repository、基準Commit、Contract Version、内容識別子を保存する
- [x] Snapshot IDを定義する
- [x] Commit、Remote変更、Map更新が参照するSnapshot ID契約を定義する

## 受け入れ条件

- [x] SnapshotからRepositoryとContract Versionを一意に追跡できる
- [x] 後続操作がSnapshot IDなしに検証済み扱いにならない
- [x] 汎用Content Addressable Storageを追加しない

## 検証

- [x] Snapshot Schema Unit Test

## Coordinator受入記録（2026-09-15）

attempt-01の実差分を確認した。変更はWrite Scope内のSnapshot identity契約2ファイルと専用Unit Test 1ファイルに限られ、Repository、基準Commit、Task Contract Version、内容識別子、Task／Execution参照、Snapshot IDを固定する。後続操作用ReferenceはSnapshot ID必須で、欠落を拒否するUnit Testを含む。永続化、Digest比較、無効化、Finalizer、汎用Content Addressable Storageは追加されていない。報告された両TypeScript検査、専用Test（4件）、ESLint、`git diff --check`はすべて成功。ACとScopeに適合するため受入対象とする。
