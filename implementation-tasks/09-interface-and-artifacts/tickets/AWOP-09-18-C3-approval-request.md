# AWOP-09-18-C3: 承認とRequestの再構成

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 設計方向：[Workspace Redesign](../../../detailed-design/ui/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-18-C0、AWOP-09-13-R3
- 所有Repository：`awop-web`

## 目的

承認とRequestで、対象・判断材料・操作を一つの流れとして追える画面へ再構成する。

## Write Scope

- `src/app/human-gates/`
- `src/app/request-contract-approval.tsx`
- `src/app/request-contract-approval.module.css`
- `tests/human-gates/`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval-scope.test.ts`
- `tests/request-contract-approval/`

## 対象

- [x] 承認Inboxと選択中対象、判断根拠、判断入力を見失わない構成へ変える
- [x] Requestの質問・回答と契約版・承認を明確に分け、状態に応じた案内を残す

## 対象外

- API、認可、判断規則、承認結果、Request状態、Routeの変更
- 根拠、履歴、Disabled理由、エラー・再試行の削除

## 受け入れ条件

- [x] 1440pxで承認対象から根拠と判断入力へ自然に進め、操作時に対象を識別できる
- [x] Requestの確認中／契約未取得／承認待ちなどで、許可される操作と理由が分かる
- [x] 390pxで一覧、根拠、入力、Error／Disabledが横溢れせず操作できる
- [x] Keyboard、Focus、Reduced Motion、認可に応じた表示を維持する

## 検証

- [x] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [x] CoordinatorのChrome 1440px／390px、承認と内容ありRequest確認

受入根拠: attempt-03のReportで対象Test、Typecheck、Lint、Build、差分検査が成功。CoordinatorはChromeでGateとRequestの1440px／390px表示、判断対象・根拠・操作の順序、Disabled理由、390pxの横溢れがないことを確認した。状態別表示、Keyboard、Focus、Reduced Motionは対象Render／Interaction Testで確認した。
