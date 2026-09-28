# AWOP-09-19-C39-D1: Task詳細の統合・構成判断Modal

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[07](../../../requirements/07-conflict-and-gates.md) 12.4、[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C39-D0
- 所有Repository：`awop-web`

## 目的

Task詳細に必要な統合・構成変更の判断を進行情報から開けるようにし、対象と根拠を確認したうえで操作できるようにする。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（Integration Confirmation／Map Change Approvalの表示とTask進行情報に限る）
- `src/app/project-dashboard/project-dashboard.module.css`（上記Modalと進行情報に限る）
- `src/app/project-dashboard/project-dashboard-logic.ts`（判断表示・候補選択のPure Helperに限る）
- `tests/project-dashboard/`（Task判断Panel／Modal Testに限る）

## 対象

- [ ] Integration ConfirmationとMap Change Approvalを必要なTaskの進行情報に短い日本語で表示し、そこから詳細Modalを開く
- [ ] Modalで対象・差異・理由・影響・候補・根拠を既存の確定済みデータから示し、構成変更判断には対象Mapへの導線を付ける
- [ ] 選択した統合対象候補・根拠を解除でき、未選択に戻した状態では送信しない
- [ ] 判断の権限・Version・古いSnapshot・Project境界と、送信後の最新状態再取得を維持する
- [ ] Modalを閉じたときTriggerへFocusを返し、Escapeと390px表示に対応する

## 対象外

- Integration／Map Change ApprovalのServer判断・永続化変更、架空の候補や根拠の生成
- Human Gateの一般Inbox（AWOP-09-21の要件更新に従う）、C32-D1の手動Finalizer

## 受け入れ条件

- [ ] 対象のあるTaskだけ進行情報から判断Modalへ移り、対象・理由・根拠・Mapを確認できる
- [ ] 候補と根拠は解除可能で、未選択・古いVersion・権限なしでは送信しない
- [ ] 閉じる・送信・Errorの後にFocusと最新状態が正しく扱われる
- [ ] 390px／768px／1440pxに収まり、Task本文で二重の大きな判断Sectionを表示しない

## 検証

- [ ] Modal Render／Interaction／API Client Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeで候補解除・Keyboard／Focus・3幅を確認

## 実装メモ

C39-D0の進行情報に差し込み、既存の送信APIを使う。Control Planeへ新しい判断項目を推測で足さない。対象MapのURLはProject内の実在する画面へ結ぶ。

## Coordinator Review（attempt-03）

WorkerのTypecheck、Lint、対象Test、Build、差分検査が成功。Chromeで統合確認・構成変更の承認の固定見出しが日本語化され、構成変更の対象・差異・理由・根拠と「構成と影響」への導線を確認した。候補と根拠の解除、閉じる際のFocus、390px／768px／1440pxの表示はattempt-02で確認済み。Fixture由来の「Remote基準Branch」「Verified Impact」等はServerから受ける自由文であり、このTicketの固定UI文言には含めない。6 Pathの差分を受け入れる。

## Coordinator Review（attempt-02）

Chromeで候補・根拠の解除後にradioへFocusが戻り、Escape後にTriggerへ戻ること、390px／768px／1440pxで横方向にはみ出さないことを確認した。WorkerのTypecheck、Lint、Render／Interaction Test、Build、差分検査は成功。ただし固定UI文言に「Map一致状態」「Mapを開く」「基準Map」「検証Snapshot」「RemoteのCommit」などが残り、C36で採用した「構成と影響」とも不一致。利用者向けの固定見出し・リンク・ラベルを日本語へ統一してから受け入れる。根拠本文など外部由来の自由文は意味を変えない。

## Coordinator Review（attempt-01）

6 Pathの差分、WorkerのTypecheck、Lint、Build、Dashboard Test 30件、Render 31件、Repository Test 13件、差分検査を確認。Chromeでは両判断Modalが進行情報から開き、Escで閉じてTriggerへFocusが戻ること、390px／768px／1440pxの横はみ出しなし、統合候補・根拠の選択解除を確認した。一方、選択解除ボタンが消えた直後にFocusがページ本体へ失われる。Modal内には「判断の詳細」＋判断名、2種類の補助説明文が残り、構成変更では`MISMATCHED`・`CONSISTENCY_MISMATCH`・`UPDATE NODE`、統合確認では根拠Codeがそのまま前面に出ており、短い日本語で対象と理由を理解できる受入条件を満たさない。修正までIN_PROGRESSを維持する。
