# AWOP-09-19-C43: 手動Finalizer Previewの一括完了確認

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、AWOP-09-19親の統合Chrome確認
- 親：AWOP-09-19
- 依存：AWOP-09-19-C32-D1、AWOP-09-19-C41
- 所有Repository：`awop-web`

## 目的

Task詳細の一つの操作で、検証からCommit、Push、Draft PRまで進むPreview Flowを実ブラウザで確認できるようにする。

## Write Scope

- `src/app/task-finalizer/`の一括操作・状態更新に直接必要なFile
- `tests/task-finalizer/`の当該Flow Test
- `tests/preview/browser-smoke.ts`のFinalizer Flow
- `tests/preview/server.ts`のFinalizer Fixture応答（実装との差が原因の場合のみ）

## 対象

- [x] Commit成功後にPush・Draft PRが未実行で止まる原因を、Web Client・Preview Fixture・smoke待機のどこか特定する
- [x] 一つのKeyboard操作で順序どおり完了し、途中失敗・Version不整合では成功を装わない

## 受け入れ条件

- [x] 隔離PreviewでFinalizer Flowを含む全`preview:check`が成功する
- [x] 一回の開始POST、順序、最終状態、再実行防止を実ブラウザと対象Testで確認する
- [x] Typecheck、Lint、Build、`git diff --check`が成功する

## 実装メモ

Coordinatorの隔離Preview 4193では、Request系Flow通過後の`inspectFinalizerFlow`が「Finalizer completion after one keyboard start」でTimeout。画面にはCommit成功、Push／Draft PR未実行と表示された。C32-D1の受入済み一括操作を維持し、Preview側の不整合か実装回帰かを切り分ける。既存4180 Previewは停止・変更しない。Worker環境でsocket bindが拒否される場合、実ブラウザGateはCoordinatorが実行する。

## Coordinator Review（attempt-01）

隔離Preview 4194で全`preview:check`を実行すると、FinalizerのEnter後にPOSTが発生せずTimeoutした。同じButtonをDOM clickで操作すると全Flowが成功した。Chrome DevTools Protocolの`Input.dispatchKeyEvent`へEnterの`text`と`unmodifiedText`を渡すと、同じKeyboard Flowも全`preview:check`を通過した。従ってBrowser smokeのキー送信形式を修正し、実ブラウザで一回のPOST・最終状態・再実行防止を再確認する。attempt-01のClient側version guardと局所Testは保持する。

## Coordinator Review（attempt-02）

Reportの3 Pathと実差分を確認した。Keyboard smokeはEnterへCR textを付与し、ClientはPOST成功結果を即時反映して古いGETへの逆戻りを防ぐ。WorkerのTypecheck、Lint、Build、対象Test、差分検査が成功。Coordinatorは変更3 Fileを隔離Previewへ反映し、4194の全`preview:check`をexit 0で確認した。このsmokeはFinalizer開始POSTを1回に限定し、Commit→Push→Draft PRの完了、完了後のButton無効化を検査する。Coordinatorの`git diff --check`も成功した。

attempt-02はWorker実行環境のsocket制約により`partial`で報告された。Coordinator Gateは完了したが、Toolingは`completed` Reportからのみ受入できるため、確認済みEvidenceをWorkerへ渡して報告を確定する。

## Coordinator Acceptance（attempt-03）

Workerは追加変更なしでCoordinator Gateを引用した`completed` Reportを提出した。実差分3 Path、受入条件、隔離Chrome・局所Validationを再照合し、`_accept`でDONEへ更新した。Web Group Branchの受入Commitは`5130412`。
