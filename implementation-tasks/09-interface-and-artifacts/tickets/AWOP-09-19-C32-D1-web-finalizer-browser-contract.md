# AWOP-09-19-C32-D1: 手動FinalizerのWeb Browser接続

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2、15.1
- 親：AWOP-09-19-C32
- 依存：AWOP-09-19-C32-D0、AWOP-09-19-C11-D3
- 所有Repository：`awop-web`

## 目的

Task詳細で手動Finalizerの状態を正しく読み、担当者の一度の操作で検証からDraft PR作成まで進める。

## Write Scope

- `src/app/task-finalizer/`
- `src/app/projects/[projectId]/tasks/[taskId]/`（表示・操作接続に必要なPath）
- `tests/task-finalizer/`
- `tests/preview/server.ts`（Control Planeと同じ単一開始操作のPreview再現に限る）
- `tests/preview/browser-smoke.ts`（上記Previewの確認に限る）

## 対象

- [ ] C32-D0の実Routeと同じ型付き要求・応答をWeb Clientで使用し、最新状態を再取得する
- [ ] 担当者へ検証開始からDraft PR作成まで一つの明示操作を示し、状態・失敗・解除条件と再開を表示する
- [ ] 非担当者、古い状態、実行中、前提未達で操作を無効にし、二重送信を抑える
- [ ] 内部工程名と個別のCommit／Push／PR実行ボタンを通常画面から外す

## 対象外

- Control Plane／Runner／Protocolの変更、実Git／GitHubへの書込み
- 自動Finalizer設定の変更

## 受け入れ条件

- [ ] Task担当者が一度の操作で現在の検証・Git進行状態と結果を確認できる
- [ ] Web Clientの要求・応答がC32-D0実Routeと一致し、成功・失敗後にServer状態を再取得する
- [ ] 非担当者・古い状態・前提未達では操作情報を漏らさず安全に無効化する
- [ ] Keyboard／Focusと390px表示を維持し、Task詳細の関連操作へ到達できる

## 検証

- [ ] API Client／Render／Interaction Test、Control Plane契約との照合
- [ ] Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome確認

## 実装メモ

C32-D0の受入済みRoute契約を先に確認する。C9／C30とのWrite Scopeは分離する。

## Coordinator Review（attempt-01）

8 Pathの差分とWorkerのTypecheck、Lint、Test、Build、差分検査を確認。ChromeのProject Admin Previewでキーボードから「検証してDraft PRを作成」を一度押すと、Pushだけ成功しDraft PRが未実行のまま残った。Preview Serverは旧Stage単位の進行を使っており、受入済みC32-D0の単一開始契約と一致しない。また、Task／ProjectのProps変更時に`useFinalizerResource`が前Taskの`data`を一時表示・送信対象にしないことを確認できる境界が必要。Previewと状態切替を修正・検証するまでIN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Preview Serverの単一開始とTask／Project切替時のデータ分離を修正。WorkerのTypecheck、Lint、Test 13件、Preview Compile／Fixture、Build、差分検査は成功した。CoordinatorがChromeでPreview Taskのボタンを一度押し、未実行のDraft PRが成功へ進み、完了表示になることを確認した。390pxでは横スクロールが発生せず、ボタン幅も収まる。完了Reportを回収し、対象10ファイルのみ`9335695`へCommitした。
