# AWOP-09-19-C32: 手動FinalizerのBrowser契約接続

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C31、AWOP-09-19-C11-D2、AWOP-09-19-C11-D3
- 所有Repository：`awop-control-plane`、`awop-web`

## 実装分担

- [C32-D0](AWOP-09-19-C32-D0-control-finalizer-browser-contract.md)：Control Planeの状態読取・手動開始・安全境界
- [C32-D1](AWOP-09-19-C32-D1-web-finalizer-browser-contract.md)：Web ClientとTask詳細の接続

二つの子Ticketの受入後、Control Plane／Webの同じ契約と否定系を親で照合する。

## 目的

Task詳細の手動Finalizerを、Control Planeの読取・実行RouteとWeb Clientの契約を揃えて実動作させる。

## Write Scope

### `awop-control-plane`

- `src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/`
- `src/control-server/workflow/finalizer/`（状態読取境界に必要なPath）
- `tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts`
- `tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts`

### `awop-web`

- `src/app/task-finalizer/`
- `tests/task-finalizer/`

## 対象

- C31で確定した手動操作フローに沿うFinalizer状態の読取契約をControl Planeへ用意する
- Web Clientの要求・応答ParseをControl Planeの実契約に合わせ、操作結果後はサーバー状態を再取得する
- commandInputを既存の検証Snapshot、安全境界、Task／Project／担当者状態から結び、Browserが送る値を権限根拠にしない
- Route／Client間の契約Testと、非担当者・古い状態・順序違反・safe stopの否定系を追加する

## 対象外

- FinalizerのGit安全検査、Operation Journal、Audit、Runner配送Protocolの変更
- 自動Finalizerの実行条件変更
- 実Git／GitHubへの書込み

## 受け入れ条件

- [ ] Task担当者がC31で定めた明示操作を実行し、最新状態と完了結果をWeb画面で確認できる
- [ ] 状態読取と操作要求・応答が同一の型付き契約で接続し、Commit→Push→Draft PRの順序を維持する
- [ ] POST入力は現行の検証SnapshotとServer状態へ結び、古い状態・前提未達・Project越境では外部Git操作前に停止する
- [ ] 非担当者はFinalizer状態・操作情報を読めず、CSRFと`TASK_EXECUTE`認可を維持する
- [ ] WebとControl Planeの契約Test、Route Integration、状態・認可の否定系が通る。Testは実Git／GitHubへ書き込まない
- [ ] 既存Task Finalizer画面のKeyboard／Focusと390px表示が保たれる

## 検証

- [ ] Control Plane Route／Integration Test、Web Finalizer API／Interaction Test
- [ ] 両RepositoryのTypecheck、Lint、`git diff --check`
- [ ] 失敗・再試行・重複送信・非担当者・古いSnapshot・前段未完了の否定系

## 実装メモ

Webの現行Clientは`GET /api/projects/{projectId}/tasks/{taskId}/finalizer`と`POST {operation, expectedVersion}`、フラットな`FinalizerView`を前提とする。Control Planeの現在RouteはPOSTのみで`{operation, commandInput, operationId?}`を受け、`finalizer`配下の操作結果を返す。C31で確定する利用者向け操作フローに合わせて前提を統一し、状態読取を含む画面契約とServer側の安全境界を同じIntegration Testで検証する。

## Coordinator Parent Acceptance

C32-D0とC32-D1は受入済み。Control PlaneのGET／POST契約とWebのParse・POST入力を照合し、Browserは`operation`と`expectedVersion`だけを送信し、Serverが検証済みSnapshotからCommand入力を組み立てることを確認した。Control Planeの専用loopback `awop_test` Integration 3件、認可・CSRF・古い状態・前段未完了の否定系、Web Finalizer Test 13件、Typecheck、Lint、Buildは成功。Chrome Previewで一度の操作からDraft PRまで完了し、390pxの横スクロールはない。関連CommitはControl Plane `9af080c`・`5ff5762`、Web `9335695`。
