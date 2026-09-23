# AWOP-09-11-C1: Error回復・Role・小画面試験

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 対応AC：AC-01〜AC-22の画面条件
- 親チケット：AWOP-09-11
- 依存：AWOP-09-11-C0

## Write Scope

- `src/app/globals.css`：既存画面の小画面レイアウトとFocus表示に必要な最小変更だけ
- `src/app/project-dashboard/`：既存Error回復、Role別不可視性、WAITING解除手順、小画面表示の変更だけ
- `src/app/human-gates/`：既存Error回復、Role別表示、WAITING解除手順、小画面表示の変更だけ
- `src/app/project-settings/`：既存Error回復、Role別表示、小画面表示の変更だけ
- `src/app/runner-settings/`：既存Error回復、Role別表示、小画面表示の変更だけ
- `src/app/request-contract-approval.tsx`：既存Error回復、Role別表示、小画面表示の変更だけ
- `tests/project-dashboard/`：Error回復、Role別不可視性、WAITING解除手順、小画面表示の最小Testだけ
- `tests/human-gates/`：Error回復、Role別表示、WAITING解除手順、小画面表示の最小Testだけ
- `tests/project-settings/`：Error回復、Role別表示、小画面表示の最小Testだけ
- `tests/runner-settings/`：Error回復、Role別表示、小画面表示の最小Testだけ
- `tests/request-contract-approval.test.ts`：Error回復、Role別表示、小画面表示の最小Testだけ

既存のsame-origin API／DTO、Control Planeの認証・認可・状態遷移、DB／Schema／Migration、Runner、Protocol、Package、共有設定、Domain判定、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。新しいUI Framework、独自Design System、API／Route、直接DBアクセス、Animationは追加しない。

## 目的

Error後の回復、Role別不可視性、小さい画面で重要操作と解除手順が読めることを結合試験する。

## 対象

- [x] Error後の再試行／対象画面遷移を実装する
- [x] Role別UI不可視性を検証する
- [x] 小画面で重要操作／解除手順を確認する

## 受け入れ条件

- [x] Error後に回復経路を提示する
- [x] 権限外操作を表示しない
- [x] 小画面でもWAITING解除手順を読める

## 検証

- [x] Role別E2E UI部分（targeted render 19件、Error／Role／WAITING状態を確認）
- [x] Responsive確認（小画面CSS／ARIAとrender Evidenceを確認。実ブラウザ操作はGUI権限外）

## Coordinator受入記録（2026-09-22）

- attempt-01のpartial Reportを確認・collectし、実装差分、`npm run typecheck`、`npm run lint`、`npm test`、`npm run build`、targeted render 19件、`git diff --check`を確認した。未確認は実ブラウザの小画面手動操作だけだった。
- attempt-02のcompleted Reportを確認・collectし、追加の不足がなく、静的CSS／ARIAとrender EvidenceでACを満たすことを確認した。`_accept AWOP-09-11-C1`を実行して`DONE`とした。
