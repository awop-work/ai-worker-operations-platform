# AWOP-09-19-C19-R10 分析ボタンの切替

- Worker: `root`
- Attempt: 手動記録／利用者追加指示
- Outcome: `completed`
- Execution Repository: `web`
- Updated At: 2026-10-06T18:58:00Z

## 実行結果

表示中RepositoryにCURRENT Mapがある場合は初期分析を非表示にし、管理者に再分析を表示する。再分析は全マップタブから利用可能。未登録Repositoryは初期分析を表示し、既存の自動モーダル表示を保持する。名称は利用者指定の「再分析」へ統一した。認可と明示的開始確認・API Contractは変更しない。

## 変更Path

src/app/project-maps/project-maps.tsx、tests/project-maps/interaction.integration.test.ts。

## 検証

関連interaction／render 51件、型検査、対象Lint、diff check成功。登録済み全タブの再分析表示と初期分析非表示、未登録の初期分析、Viewerの開始不可、明示的再分析フラグのPOST保持を確認。実行checkoutへ反映。新規解析・DB変更・Commit・Push・PRなし。

## Findings

先の「再解析」表示名はこの追加指示で「再分析」に置き換わる。

## Follow-up

なし。
