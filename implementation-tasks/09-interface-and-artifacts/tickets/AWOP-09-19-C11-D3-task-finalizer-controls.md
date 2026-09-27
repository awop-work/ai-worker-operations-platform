# AWOP-09-19-C11-D3: Taskの手動Finalizer操作

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D2、AWOP-09-19-C3
- 所有Repository：`awop-web`

## 目的

Task担当者がOFFの自動設定を手動操作で補えるよう、Task詳細からCommit・Push・Draft PRを安全に実行できるようにする。

## Write Scope

- `src/app/projects/[projectId]/tasks/[taskId]/`
- `src/app/task-finalizer/`
- `tests/task-finalizer/`
- `tests/preview/fixtures.ts`
- `tests/preview/fixtures.test.ts`
- `tests/preview/server.ts`（Finalizer状態のローカルPreviewに必要な範囲）

## 対象

- [x] Commit・Push・Draft PRの進行状態と前段依存を日本語で示し、前段成功後だけ後段を操作可能にする
- [x] Task担当者だけが操作でき、非担当者には情報漏えいなく操作不可を示す
- [x] Projectの自動設定がOFFでも手動操作を使え、自動処理と同じServer安全検査へ接続する
- [x] 実行中、成功、再試行可能な失敗、安全停止を表示し、二重送信を抑える
- [x] 複数Task・複数操作状態のPreview FixtureとInteraction Testを用意する

## 対象外

- Project設定の変更、Server認可・Finalizer処理、実Git／GitHubへの書込み
- 自動Merge、画面からのForce Push、AIによる無確認操作

## 受け入れ条件

- [x] Task担当者の手動Commit→Push→Draft PRが順序を守り、二重操作を避ける
- [x] 非担当者、前段未完了、古い状態、Runner不在、処理中では安全に操作不可となる
- [x] 成功・待機・失敗が内容を誤認させず、Keyboard／Focusと390px画面を含めて操作できる

## 検証

- [x] Render／Interaction Test、Preview Fixture Test、Typecheck、Lint、`git diff --check`、CoordinatorのChrome確認

## Coordinator Review

- Worker-1 attempt-02 Reportのcommit `160df0c231e6a7cc6ae2c715e98276ef98d5bb51`を確認。親`bef664f7ed95cc3d418ec0531dbcceb269cf6f65`からの変更は12個のWrite Scope Pathに限定され、`git diff --check`成功。Workerはproduction／preview／test Typecheck、対象Lint、Web Build、Finalizer／Preview Test 17/17成功を報告。
- Chromeのlocal Previewを390px幅で確認。担当者のCommit成功後にPush、Push成功後にDraft PRが有効になる順序、各成功後の状態と無効化を確認。Enterで操作し、完了後Tabで次の利用可能操作へFocusが移ることを確認。非担当者には操作不可理由だけが表示され、操作情報は露出しない。実行中とTask状態が操作を許さないケースでも操作は無効。Retryable failure／safe stop状態はRender Testで確認した。Preview操作はfixture内だけで、製品DB・実GitHubへの書込みなし。
