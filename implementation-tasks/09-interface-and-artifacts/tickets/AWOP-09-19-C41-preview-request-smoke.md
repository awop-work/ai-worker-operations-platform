# AWOP-09-19-C41: Request Preview smokeの一覧復帰確認

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、AWOP-09-19親の統合Chrome確認
- 親：AWOP-09-19
- 依存：AWOP-09-19-C29、AWOP-09-19-C30、AWOP-09-19-C39-D3
- 所有Repository：`awop-web`

## 目的

現行のRequest画面で、詳細から本人の依頼一覧へ戻るPreview browser smokeを安定して検証できるようにする。

## Write Scope

- `tests/preview/browser-smoke.ts`のRequest一覧復帰確認
- 実画面に欠陥があると判明した場合は、実装変更を始める前にCoordinatorへ報告する

## 対象

- [x] Request詳細から一覧へ戻り、「自分の依頼」タブを操作できることを実DOMの準備後に確認する
- [x] 既存の本人・Project境界とTask PR smokeを維持する

## 受け入れ条件

- [x] 隔離PreviewでRequest詳細から一覧へ戻るsmokeを含むRequest系Flowが成功する。全smokeの別画面で止まる場合は別Ticketで扱う
- [x] 対象Test、Preview Typecheck、Lint、`git diff --check`が成功する

## 実装メモ

C39-D3 attempt-03の全`preview:check`はRequest詳細から一覧への`Page.navigate`後、`#request-tab-mine`をクリックできず停止した。D3に限定したPRあり／なし・390px／768px／1440px・Keyboard／Focus smokeは隔離Chromeで成功済み。既存4180 Previewは利用中のため停止・変更しない。実画面に欠陥があればTestだけで隠さず報告する。

## Coordinator Review（attempt-01）

Reportと`tests/preview/browser-smoke.ts`のDOM準備待ち・選択状態確認の差分を照合した。WorkerのTypecheck、Preview Typecheck、対象Lint、差分検査は成功。Coordinatorが一時コピーの隔離Preview 4193で全smokeを実行し、Request作成・本人一覧・詳細からの復帰・別User／別Project境界のFlowが通過したことを確認した。全smokeはその後のTask FinalizerでCommit成功後にPush／Draft PRが未実行となり停止した。C41のRequest範囲は成立し、Finalizerの停止点は別Ticketで扱う。Reportは実ブラウザ未実行時点の`partial`なので、検証Evidenceを反映したcompleted Reportを受け取り直す。IN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Reportの1 Pathと既存差分を照合し、追加変更がないことを確認した。Coordinatorがattempt-01と同じ差分で隔離ChromeのRequest作成、本人一覧、詳細からの復帰、別User／別Project境界を確認済み。WorkerのTypecheck、Preview Typecheck、対象Lint、差分検査も成功している。後続Finalizerの停止はC43で扱い、C41の全受入条件を満たす。
