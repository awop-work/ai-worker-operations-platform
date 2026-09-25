# AWOP-09-19-C3: 概要とTask詳細の情報整理

- 状態：BACKLOG
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C2、AWOP-09-19-C10、AWOP-09-18-C1
- 所有Repository：`awop-web`

## 目的

概要を本人の仕事に集中させ、Task詳細の意味と概要を初見でも理解できる表示にする。

## Write Scope

- `src/app/project-dashboard/`
- `src/app/task-comments/`
- `src/app/current-user/current-user-api.ts`、`src/app/current-user/current-user-logic.ts`（本人IDの契約のみ）
- `tests/project-dashboard/`、`tests/task-comments/`、`tests/current-user/` の対応Test

## 対象

- [ ] 概要の「Task Board」と「現在の作業」の重複見出しを1つにし、件数は数字だけを示す
- [ ] 概要のTask Boardは認証済み本人の担当Taskだけを表示する。本人ID未取得時に他人のTaskを本人扱いしない。TaskページのProject全体一覧は維持する
- [ ] 概要のProject全体Runner Panelを外す。`Baseline Map` は「現在の構成」と表示し、必要な箇所で「基準Branchに統合済みの構成」と説明する
- [ ] Task詳細にServerが返す概要を表示し、値がない場合は事実に沿う空状態にする
- [ ] Task詳細の `Runner・Gate`、`Map・Artifact・Evidence・Validation` の見出し・説明を初見向け日本語に直す。内部IDと実データは保持する
- [ ] コメント領域の `TASK CONTEXT` と `Plain Text` を外し、コメント見出しを1つにする

## 対象外

- Task APIやProject全体一覧の認可変更、架空の概要生成
- Runner本人情報の表示先（C8）

## 受け入れ条件

- [ ] 複数担当者を含むProjectで概要は本人Taskのみ、Taskページは全Project Taskを表示する
- [ ] 本人情報が未取得・失効した場合に他人Taskを漏らさず、取得失敗と空状態を区別する
- [ ] 概要・Task・コメントで指定した重複見出しと技術用語が整理され、内容あり・なしの双方が読める

## 検証

- [ ] 対象Test、Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome 3幅確認
