# AWOP-09-19-C19-R7-W: 下書き編集UIと1始まり表示

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：`requirements/08-maps.md` 13.7～13.9、`requirements/09-interface-and-artifacts.md` 14.3
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R6

## 目的

利用者が基準構成の下書きを安全かつ簡潔に確認・確定できるようにする。Web所有の変更を行う。

## Write Scope

- src/app/project-maps/project-maps.tsx
- src/app/project-maps/project-maps-api.ts
- src/app/project-maps/project-maps-logic.ts
- src/lib/display-version.ts
- src/app/request-contract-approval.tsx
- src/app/human-gates/HumanGates.tsx
- src/app/human-gates/HumanGateJudgment.tsx
- src/app/project-dashboard/project-dashboard.tsx
- tests/project-maps/
- tests/

## 受け入れ条件

- [x] 親Ticketで定めた担当Repositoryの挙動と拒否条件を満たす。
- [x] 変更前の欠陥を検出するTest、型検査と必要な局所回帰が成功する。
- [x] 既存未Commit差分を保持し、Commit・Pushを行わない。

## 検証

公開操作・配布物・永続化の所有境界で関連Testを実行する。Runtime SourceのRepository跨ぎImportはしない。

## 完了記録

2026-10-06に実装・通常checkoutへの反映と受入を完了。Web関連73件、Dashboard37件、専用PostgreSQL24件が成功。Runner 0.1.38は全Unit734件成功・既存1件skip、実Gitを含む対象7件成功、署名・Apple公証・公式配布物検証が成功。ダウンロード、installed service、Applications Appを同版へ更新し、接続・Codex AVAILABLEを確認。既存Draftは通常の保存操作で.env metadataを除外し、DRAFTと履歴を維持。Commit・Push・PRなし。
