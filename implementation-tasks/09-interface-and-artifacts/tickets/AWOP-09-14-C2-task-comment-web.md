# AWOP-09-14-C2: Task Detailのコメント閲覧・登録UI

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：AWOP-09-14-C1の固定API、AWOP-09-13-R2の受入済みTask Detail／共通Shell
- 所有Repository：`awop-web`

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（Task Detailへの接続部分）
- `src/app/project-dashboard/project-dashboard.module.css`（Task Detailのコメント表示部分）
- `src/app/project-dashboard/project-dashboard-api.ts`
- `src/app/task-comments/`内の専用Component／Logic
- `tests/project-dashboard/`内の対象Test
- `tests/task-comments/`内の対象Test

## 目的

既存Task Detailでコメントを読み、Project参加者がPlain Textを投稿できるようにする。

## 対象

- [x] 投稿者・日時・本文を時系列で表示し、コメントがない状態も示す
- [x] Textareaと送信操作をTask Detailへ置き、送信中の重複操作を防ぐ
- [x] 成功後の履歴反映、取得／投稿失敗と再試行、入力内容の保持を扱う
- [x] 既存Console v7の見出し・行密度・Focus・390px配置に合わせる

## 対象外

- コメントの編集・削除、添付、通知、Markdown／HTML実行、Task状態変更

## 受け入れ条件

- [x] 認可済みProject参加者がTask Detailからコメントを投稿し、再読込後も履歴が読める
- [x] 空白・長すぎる本文は送信前にも説明し、Server拒否時に本文を失わず再試行できる
- [x] 投稿者・日時・本文が長くてもDesktop／390pxで横溢れせず、Keyboard／Focusとreduced-motionを保つ
- [x] 存在しないTask、取得失敗、POST失敗時に既存Task詳細と権限境界を退行させない
- [x] same-origin `/api/*`を使い、Clientは認可の根拠にならない

## 検証

- [x] Client Parser、Render、投稿Interactionと失敗復帰の対象Test
- [x] Typecheck・Lint・Build・`git diff --check`
- [x] 実Component＋実CSSで1440px／390px、長文、Keyboard、空・成功・失敗状態を確認

## 実装メモ

Control Plane C1のDTOを固定入力とし、Webだけで保存したように見せない。R2と同じ`project-dashboard` Fileへ変更するため、R2の受入とScope競合解消後にDispatchする。

## Coordinator開始判断（2026-09-24）

C1のsame-origin APIとAWOP-09-13-R2のTask Detail／共通ShellはDONE。Web Session Worktreeは受入済み09-13実装Commitから作成した`coordination/awop-09-14-task-comments`へ切り替え、cleanであることを確認した。C1のGETは`{ comments: [...] }`、POST成功は201で作成したCommentを返す。Commentの公開項目は`taskCommentId`、`taskId`、`authorUserId`、10進Stringの`sequence`、`body`、ISO形式の`createdAt`。失敗時は`{ error: code }`を返し、認可・入力・CSRF・保存失敗を区別できる。Clientは既存のCSRF取得・same-origin送信方法を使い、Author表示を欠かさず、再試行時の本文を保持する。

## Coordinator実画面確認（2026-09-24）

Worker attempt 2の実Component Interaction Test 3件と既存のParser／Render Testを確認した。CoordinatorはWeb開発画面をChromeで開き、ブラウザのsame-origin API応答を検証用データに一時置換して実Componentと実CSSを確認した。1440pxと390pxで長い投稿者ID・本文は横溢れせず、390pxでは空履歴、送信中、POST 503後の本文保持と再試行、201後の履歴反映を確認した。TextareaからTabで送信ボタンへ移り、`:focus-visible`が有効だった。reduced-motionを有効にした390pxでも横溢れなく表示できた。検証用のCookie、通信捕捉、表示設定は解除した。実Server／DBを通したWebとControl Planeの統合確認は親TicketのGateに残す。
