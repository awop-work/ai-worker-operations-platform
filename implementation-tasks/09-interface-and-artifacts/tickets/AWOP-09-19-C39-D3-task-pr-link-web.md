# AWOP-09-19-C39-D3: Task詳細の作成済みPR導線

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C39-D2
- 所有Repository：`awop-web`

## 目的

Taskに紐づく作成済みPRが確認できる場合、Task詳細の成果からそのPRを開けるようにする。

## Write Scope

- `src/app/project-dashboard/project-dashboard-logic.ts`のTask読取型
- `src/app/project-dashboard/project-dashboard-api.ts`のTask応答Parse
- `src/app/project-dashboard/project-dashboard.tsx`のTask成果表示
- `src/app/project-dashboard/project-dashboard.module.css`の上記表示
- `tests/project-dashboard/`のTask読取・表示Test
- `tests/preview/`のPRあり／なしTask応答

## 対象

- [x] Serverが確認済みとして返したPR番号・URLだけをTask詳細の成果に表示する
- [x] PRがないTaskは架空リンクを出さず、実在するTaskとProjectの境界を守る
- [x] PreviewでPRあり／なし両方を確認できる

## 受け入れ条件

- [x] 作成済みPRのあるTaskから対応PRへ進める
- [x] PRなし・不正URL・別Projectの値から外部リンクを生成しない
- [x] 390px／768px／1440px、Keyboard／Focus、対象Test、Typecheck／Lint／Build、`git diff --check`を確認する

## 対象外

- PRの作成・Merge、ServerのPR投影、外部GitHub呼出し

## 実装メモ

D2の確定したTask読取契約を使用する。既存の外部URL検証を再利用し、URLだけを文字列から推測しない。

## Coordinator Review（attempt-01）

Reportの9 PathとWeb差分を照合した。D2の`draftPullRequest`をParseし、PR番号とHTTPS URLの整合を確認した場合だけTask成果にリンクを出す。PRなし・不正URL・別Projectを扱う対象Test、Typecheck、Lint、全Test、Build、差分検査はWorker報告上成功。既存Preview Serverが4180で稼働しNext.jsの`.next/dev/lock`を保持しているため、`preview:check`と390px／768px／1440pxのTask詳細・Keyboard／Focus確認は未成立。利用中のServerを停止・上書きせず、隔離した検証環境でPRあり／なしTask詳細の画面とリンクのFocus・遷移を確認し、結果をReportへ記録する。部分成果なのでIN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Reportの10 Pathと追加されたTask PR Preview smokeを照合した。Worker環境ではsocket bindが`EPERM`で実ブラウザを実行できなかった。Coordinatorが差分を一時コピーし、既存4180 Previewに触れず4193で実行した。全`preview:check`は先行のRequest画面で旧名称「依頼センター」を待ってTimeoutになった。D3専用に絞った実ブラウザ実行は390pxのPRありTaskまで到達したが、追加smokeの`.artifactReferenceLink` selectorがCSS Modulesの実DOM classと一致せず、リンク検出が`null`となった。実装本体の不具合とはまだ判定しない。Workerは実DOMの意味的な要素とURLでリンクを特定し、既存Previewの現行文言にsmoke期待値を合わせる。実ブラウザの再検証はCoordinatorが隔離Previewで実施する。IN_PROGRESSを維持する。

## Coordinator Review（attempt-03）

Reportと`tests/preview/browser-smoke.ts`の修正差分を照合した。PRリンクは実DOMのURLを持つ`a`要素で確認し、Request画面の現行名称にsmoke期待値を更新した。Worker報告のTypecheck、Preview Typecheck、対象Lint、全Test、差分検査は成功。attempt-01のBuild成功から製品Sourceに追加変更はない。Coordinatorは一時コピーの隔離Preview 4193とChromeで、390px／1440pxのPRありTaskの確認済みURL・番号・Keyboard Focus、768pxのPRなしTaskでリンク非表示を確認し、D3に限定したsmokeがexit 0となった。全`preview:check`はD3の検証へ到達する前に、Request画面の`#request-tab-mine`クリックで停止するため、親Ticketの統合確認で別途扱う。D3の対象・受入条件は成立した。
