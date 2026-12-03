# AWOP-09-22-C2 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T04:25:00Z

## 実行結果

Dashboard と Task 詳細に、現行復元世代の実行に紐付く Runner と、最新の指示・結果から読んだ操作状況を追加した。Finalizer が保存した Draft PR は、同じ Project、Task、Snapshot と指示の結果であることを照合し、正規の HTTPS URL と番号を表示する。

## 変更Path

- `crates/awop-control-plane/src/browser_dashboard.rs`
- `crates/awop-control-plane/src/browser_dashboard_details.rs`
- `crates/awop-control-plane/src/browser_dashboard_execution.rs`
- `README.md`

## 検証

- 隔離 DB の `current_execution_projects_its_runner_and_the_saved_result` 成功。保存済み結果の優先と別復元世代の非表示を確認した。
- Draft PR の URL と番号の一致、資格情報、クエリ、フラグメントを含む URL の拒否を単体テストで確認した。

## Findings

- 旧版の `project-dashboard-read-model-mapping.ts` と `dashboard-operation-read.ts` に従い、通常の実行の状態を保存済みデータから読む。
- 取消後処理、統合確認、Map 変更承認の Dashboard 投影には未移植の経路がある。

## Follow-up

- 取消に関する Evidence と安全停止の表示、統合確認、Map 変更承認を既存の表示規則に合わせる。
