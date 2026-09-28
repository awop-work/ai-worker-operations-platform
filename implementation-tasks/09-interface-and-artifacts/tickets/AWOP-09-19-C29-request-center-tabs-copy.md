# AWOP-09-19-C29: 依頼画面の切替とエラー文言

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[03](../../../requirements/03-request-contract.md) 6.1、6.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C13
- 所有Repository：`awop-web`

## 目的

新しい依頼と本人の依頼一覧を分かりやすく切り替え、失敗した操作と理由が一致する画面にする。

## Write Scope

- `src/app/request-center/request-center.tsx`
- `src/app/request-center/request-center.module.css`
- `tests/request-center/`

## 対象

- [x] 「新しい依頼」と「自分の依頼」をタブで切り替え、選択した内容と現在位置を明示する
- [x] `REQUEST INTAKE`と日本語見出しの重複、操作判断に不要な補助説明を整理する
- [x] 「依頼を作成できません」と「依頼が見つかりません」を同時に示さず、作成・一覧取得・詳細取得・回答送信の失敗を各操作に対応させる
- [x] 既存Request作成、本人限定一覧、詳細への遷移と戻り導線を保つ

## 対象外

- Request／Task Contractの状態・認可・API変更
- Preview ServerのRequestデータ追加（C30）
- AWOP-09-21のWeb Chat／計画Role実装

## 受け入れ条件

- [x] Project参加者がKeyboardでも二つのタブを切り替えられ、選択中のタブと内容が一致する
- [x] Loading／Empty／Error／Retryと作成後の遷移で、現在の操作に合う見出しと文言を示す
- [x] 未承認Requestの本人・Project境界と作成Permissionを維持し、他人の情報を表示しない
- [x] 390pxでも操作と文言が収まり、既存Requestの作成・一覧・詳細導線を壊さない

## 検証

- [x] Request CenterのRender／Interaction／API Client Test
- [x] 権限・本人境界・通信失敗の否定系
- [x] Typecheck、対象Lint、Build、`git diff --check`

## 実装メモ

Web Group Branch `coordination/awop-09-19-ui-review-followup`でC7の`src/app/human-gates/`とPreview Scopeを避けて進める。Previewに内容のあるRequestを追加するC30の前に、Component Fixtureで状態を検証する。

## 受入記録

Web Group Branch commit `d9b074e`の3 Pathを確認。Focused 13件、Typecheck、Lint、Build、差分検査のWorker記録を照合した。Coordinatorは同commitの隔離PreviewをChromeで確認し、マウス・左右キーでタブと内容が同期すること、390pxで横スクロールがないことを確認した。Preview一覧のデータ不足はC30で扱う。
