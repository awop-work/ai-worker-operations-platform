# AWOP-09-19-C3: 概要とTask詳細の情報整理

- 状態：DONE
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
- `tests/project-dashboard/` の対応Test
- `tests/task-comments/` の対応Test
- `tests/current-user/` の対応Test

## 対象

- [x] 概要の「Task Board」と「現在の作業」の重複見出しを1つにし、件数は数字だけを示す
- [x] 概要のTask Boardは認証済み本人の担当Taskだけを表示する。本人ID未取得時に他人のTaskを本人扱いしない。TaskページのProject全体一覧は維持する
- [x] 概要のProject全体Runner Panelを外す。`Baseline Map` は「現在の構成」と表示し、必要な箇所で「基準Branchに統合済みの構成」と説明する
- [x] Task詳細にServerが返す概要を表示し、値がない場合は事実に沿う空状態にする
- [x] Task詳細の `Runner・Gate`、`Map・Artifact・Evidence・Validation` の見出し・説明を初見向け日本語に直す。内部IDと実データは保持する
- [x] コメント領域の `TASK CONTEXT` と `Plain Text` を外し、コメント見出しを1つにする

## 対象外

- Task APIやProject全体一覧の認可変更、架空の概要生成
- Runner本人情報の表示先（C8）

## 受け入れ条件

- [x] 複数担当者を含むProjectで概要は本人Taskのみ、Taskページは全Project Taskを表示する
- [x] 本人情報が未取得・失効した場合に他人Taskを漏らさず、取得失敗と空状態を区別する
- [x] 概要・Task・コメントで指定した重複見出しと技術用語が整理され、内容あり・なしの双方が読める

## 検証

- [x] 対象Test、Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome 3幅確認

## Coordinator Review

Attempt-01のcompleted Reportを回収後、ChromeのProject概要を1440px／768px／390pxで確認した。1440pxと390pxは読め、390pxで水平overflowはなかった。一方768pxでは固定サイドバー横のカード幅が狭く、`INTEGRATION_CONFIRMATION`とTask metadataの状態・担当者名が読みづらい位置で折り返されたため、受入せず`_request-changes AWOP-09-19-C3`を実施した。Attempt-02をWorker-2へ再Dispatchし、768pxの可読性改善と3幅の概要・Task詳細・コメント確認を依頼した。TicketはIN_PROGRESS。

Attempt-02のCSS修正をChromeで確認した。概要は1440px／768px／390px、Task詳細とコメントは各3幅を表示し、いずれも横overflowはなかった。768pxの概要ではmetadataの「レビュー」が「レビュ」と「ー」に分断されたまま。またTask詳細のMap承認状態では`CONSISTENCY_MISMATCH`が狭い右列で1440px／768pxとも数文字ずつに折り返される。metadata全体を次の行へ移せるようにし、識別子も単独の読める行／ブロックにする必要がある。受入せず`_request-changes AWOP-09-19-C3`を再実施し、Attempt-03をWorker-2へ依頼する。

Attempt-03のReportを回収し、Chromeで概要・Task詳細・コメントを1440px／768px／390pxで再確認した。Task詳細のMap承認コードと390px表示は読め、各幅に横overflowはない。一方768pxの概要ではTask Boardの「内部工程: レビュー」が依然として「レビュ」と「ー」に分断される。DOM確認ではこの表示が`.taskBoardMeta`の2列グリッド（各約79px）内にあり、値要素が約33px幅になっていることを確認した。Attempt-03で変更された`.compactDetails`規則はこのmetadataに適用されていない。Task Boardの実際のmetadataを対象に、ラベルと値が十分な幅で読めるレスポンシブ配置へ修正する。受入せず`_request-changes AWOP-09-19-C3`を再実施し、Attempt-04を依頼する。

Attempt-04では実際の`.taskStateSummarySingle .taskBoardMeta`を900px以下で1列にし、DOM計測で768pxの値要素が45px幅・16px高に収まることを確認した。概要を1440px／768px／390pxで開き、Task Boardの「レビュー」が分断されないこと、横overflowがないことをChromeで確認した。Task詳細とコメントはAttempt-03の同じCSS Snapshotで3幅確認済みで、Map承認状態コードとコメント欄を含め横overflowなく読める。変更PathはProject Dashboard CSSのみ。Attempt-04のlint、11 Tests、build、typecheck、`git diff --check`もpass。全ACを満たすため受入する。
