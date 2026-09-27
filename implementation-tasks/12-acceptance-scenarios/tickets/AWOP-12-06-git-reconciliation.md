# AWOP-12-06: Git Remote変更とReconcile試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-13、AC-14、AC-18
- 対応AC：AC-13、AC-14、AC-18
- 依存：AWOP-04、AWOP-05
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`。Local bare Remoteと合成Repositoryだけを使う

## Write Scope

- `tests/integration/awop-12-06/git-reconciliation.test.ts`（新規。既存Finalizer／Remote／Cancelの境界を結ぶ）
- `tests/integration/awop-12-06/`内の合成Local Git Fixture（必要な場合だけ新規）

製品Source、Schema、Migration、既存の他Ticket Test、Runner／Protocolを変更しない。実装欠陥が分かった場合は期待値を緩めず、所有Repositoryと最小Scopeを`partial` Reportで示す。

## 目的

検証後変更、Remote Head移動、通知喪失、Squash、Revertを安全に判定できることを確認する。

## 対象

- [x] 検証Snapshot後にFile、Mode、Contract、Impactを変更する
- [x] Push前後にRemote Branchを進める
- [x] Squash、Cherry-pick、RevertのFixtureを作る

## 対象外

- Force Pushと自動Merge

## 受け入れ条件

- [x] 不一致時に外部書き込みまたはDONEを止める
- [x] 通知喪失時にGit操作を無条件再実行しない
- [x] 自動確定不能な統合をIntegration Confirmationへ送る

## 検証

- [x] Local GitとRemote E2E
- [x] Operation ID再送Test
- [x] Integration Evidence確認

## 実装メモ

通常試験はLocal bare Remoteで閉じる。外部Git Serviceを使う試験は、対象と送信内容の承認後にだけ行う。

## 開始判定（2026-09-25）

領域04のFinalizer／Snapshot／Remote統合・Cancel Reviewと、領域05のLocal Git・再接続契約は実装済みである。一般Task TransportのAWOP-05-11は別途`IN_PROGRESS`だが、本Ticketの合成Local bare Remoteと固定済みGit操作契約には不要である。外部Git Serviceを使わず、既存のLocal Git FixtureとResult replay試験を再利用する範囲は開始できる。正式受入ではTest固有のGit／Audit／Evidenceを確認し、未完成の一般Task実機経路を代替したとは扱わない。

Testは既存`tsconfig.control-plane-tests.json`の`tests/integration/awop-*/**/*.test.ts`に含まれる階層へ置き、進行中のAWOP-12-04と同じ`tsconfig`へ書かない。

attempt-01はLocal bare Remoteの4 Test、Typecheck、対象Build／既存関連15 Testが成功した。File／Mode差分後の比較入力が固定Digestで実Git状態に接続されず、Remote Head移動もPush前だけだったため、最終受入は保留した。attempt-02では本Ticketの新Test内で実Git内容とModeを比較入力へ結び、Push後のRemote移動・再送抑止を追加して局所検証する。

## 受入確認（2026-09-25）

attempt-02の差分は指定された新Testだけ。`git ls-tree`とblobからFile／ModeのManifest Digestを作り、Snapshotとの差異でFinalizerが拒否してRemote Headが動かないことを確認した。Push前とPush後の別actorによるRemote更新、通知喪失後の再送抑止、Squash／Cherry-pick／Revertの異なる履歴、Integration Confirmation待ちをLocal bare Remoteで確認した。Workerの対象Typecheck／Build、新Test 5 pass／0 fail、attempt-01の関連既存15 pass、差分検査を確認した。外部Git Serviceは使用していない。
