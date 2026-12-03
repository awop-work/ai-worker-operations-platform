# AWOP-10-35-C9: Map承認の入力変換を既存logicへ集約

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35 元計画4、requirements/09-interface-and-artifacts.md、requirements/07-conflict-and-gates.md、requirements/02-project-access.md
- 対応AC：該当なし（利用者依頼）
- 依存：なし。共有Web出力の検証は専用一時出力または直列とする。

## 目的

Map承認の入力変換を既存logicへ集約。公開挙動・安全条件を保ち、同じ規則の同期修正をなくす。

## Write Scope

- `web:src/app/project-dashboard/project-dashboard.tsx`
- `web:src/app/project-dashboard/project-dashboard-logic.ts`
- `web:tests/project-dashboard/logic.test.ts`
- `web:tests/project-dashboard/decision-modal.interaction.test.ts`
- `web:tests/project-dashboard/render.integration.test.tsx`

## 対象

- [ ] 同じ責務の重複のみを既存所有者へまとめる。
- [ ] 公開境界の成功・拒否・失敗を対象検証で保護する。

## 対象外

RETURN条件緩和、非同期Lifetime/loader identity修正、Maps再構成、legacy export削除、routing・Client境界・依存・Protocol変更、一般UI再設計。

## 受け入れ条件

- [x] 同じimmutable draftをrender時と最新Task再読後の検証で使い、既存logic内の一つの変換でchoice別のsubmissionを生成する。APPROVE/REJECTはRETURN項目を送らず、RETURNのtrim・Evidenceのcomma/newline変換を維持する。
- [x] getTask→既存の最新状態検証→最大1回送信→成功callbackの順序と拒否優先順を保つ。changeSet/baseMapVersion/matching/gate/version/approver/statusの不一致、取得失敗時に送信しない。入力条件・API/wire・エラー表示・focus/modal/key/lifetimeを変えない。
- [x] 公開UI操作から実default HumanGate adapterを通る送信bodyを確認する。APPROVE/REJECT/RETURN、遅延したstale応答の無送信、最新取得不能と失敗retry時の入力保持を既存harnessで保護し、既存logic/API/interactionと型検査・変更PathLint/diffが成功する。
- [x] 独立レビューで同値性と不要重複除去を確認し、既存Node/CIと他者差分を保持する。最終check/nested/buildはCoordinator所有で、実Browser検証の限界を区別する。

## 検証と分担

Workerは全文・Callerと既存Testを確認し、既存configと依存で対象Test・source型検査・Lint/diffを実行する。新規toolはTypeScriptで型検査する。全体check/nested/Next buildは最後のWeb snapshotでCoordinatorが一度実行する。DB/server変更はなくDB testを新設しない。lifecycle/focusを変えないため実Browser検証はこの子の必須ではないが、Node harnessの限界を記録する。

## 根拠

[全文調査](../../summaries/2026-10/23/20261023T054110Z-web-ui-refactor-boundaries-20261023-slot-1-attempt-01.md)を現在Sourceと照合した。Current dashboard1187-1249 repeats the same fields in two validations and payload creation. Existing logic533-542 optional RETURN type and validation673-683 own input rules; adapter1992-2025 owns distinct transport mapping. Immutable local draft and normalized result belong existing logic, no component/hook/framework split.

## Scope clarification

Keep the exported MapChangeApprovalSubmission API type compatible. Choice-specific construction does not authorize tightening public optional fields or changing RETURN requirements. The existing validator remains the only policy owner; the new conversion reads the same immutable local draft and trims/builds a payload only after that validator passes. The adapter retains its runtime boundary validation and action-to-choice mapping. No new stale reason or validation priority.

## Coordinator follow-up evidence

The required independent review is now accepted with no findings. Root verified inverse whole-source and payload AST equivalence, exact three hashes, and actual target49/54pass summaries. Root final Web103root and553nested tests, lint/typecheck/Next build all succeeded at source d2f14f4678f57a29478e92c533ed459bb1e30b91f3747caa0307af83e2d08084. Only a completed handoff report with source verification remains; no edits or repeated green tests.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
