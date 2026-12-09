# review-g1-demo-failed-analysis-retry 実行Summary

- Task: review-g1-demo-failed-analysis-retry
- Worker: slot-1
- Attempt: 43c1a175-9347-47b2-89fb-ee7215cbca5b
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-08T01:47:02.614Z

## 実行結果

固定Webの通常画面には、失敗済み初期解析を手動で再実行する操作はありません。固定Control Planeには管理者向けの正規発行APIがありますが、前回Bindingの状態と現在の認可・実行条件によって結果が異なるため、Stagingで再発行できるとは確認できません。Staging操作は行っていません。

## 変更Path

- なし

## 検証

- git show 68adf446 および git show ecd2b5c7 による指定ファイルの読取、指定要件の照合: 固定コミットの対象コードと指定要件を静的に確認。外部接続、Staging操作、DB更新、実行テストは行っていない。

## Findings

- 報告（未検証）: 観察: Webでは初期解析の進捗と失敗理由を表示でき、最新状態の再取得もできる。ただし開始ダイアログは codeGraphRefresh が true の場合に限定され、初期解析用の開始操作は通常画面から到達できない。画面の再取得は解析の再実行ではない。根拠: web/src/app/project-maps/project-maps.tsx:636、:644、:1135、:1144、:1150、:1223。
- 報告（未検証）: 観察: Control Planeは GET・POST /api/projects/{projectId}/baseline-analysis を提供する。POSTはCSRF、認証、ProjectSettingsManageとPROJECT_ADMINを検査し、repositoryIdとrunnerIdを受け取る。Web API ClientにもこのPOSTが残る。根拠: control-plane/crates/awop-control-plane/src/browser_baseline_analysis.rs:28、:96、:120、:389、web/src/app/project-maps/project-maps-api.ts:107、:415。
- 報告（未検証）: 観察: 発行にはRepositoryと確認済みCommit、有効な基準Branch、Map root、RepositoryへのRunner実行許可、利用可能なRunnerとCLI、Runner所有者の有効なProject参加・Task実行権限などが必要。確定済みBaseline、確認待ちDraft、進行中解析も新規発行の条件に影響する。根拠: control-plane/crates/awop-control-plane/src/browser_baseline_analysis.rs:167、:220、control-plane/crates/awop-control-plane/src/browser_baseline_analysis_start.rs:28。
- 報告（未検証）: 観察: 同一条件のACTIVEまたはCLAIMED Bindingが残る場合、APIは既存Bindingを扱う。CLAIMEDはDraftがあればRESUMABLEを返し、期限内ACTIVEは委譲状態等を検査して既存Bindingを返すか競合となる。期限切れACTIVEは期限切れ処理後、新規発行条件を再検査する。対象外の終端Bindingしかなく、新規発行条件と一意制約を満たす場合は新しいBindingを発行しうる。ANALYSIS_FAILEDという表示だけでは、どの分岐になるか判定できない。根拠: control-plane/crates/awop-control-plane/src/browser_baseline_analysis_start.rs:99、:131、:173、:178。
- 報告（未検証）: 観察: 自動発行側は、そのRepositoryに委譲状態IN_FLIGHT、ACCEPTEDまたはFAILEDの初期解析Bindingが存在する場合などを既開始として扱う。したがって失敗表示後に自動再実行されるとは期待できない。根拠: control-plane/crates/awop-control-plane/src/automatic_analysis.rs:270。
- 報告（未検証）: 正式要件: requirements/09-interface-and-artifacts.md:85 は登録後の条件付き自動開始、:89 は初期分析開始ボタンを表示しないこと、:91 は確定Mapの手動再分析、:97 は明示失敗と期限切れの区別、:103 は自動再実行を追加しないことを定める。一方、requirements/08-maps.md:134-136 には初期解析をProject Adminの明示操作で開始する記述があり、指定要件間に不整合がある。
- 報告（未検証）: 提案: 失敗済み初期解析の手動再試行を将来追加する場合は、まず上記要件の整合と正式な対象範囲を確定する。失敗・期限切れ・結果不確定の区別、再発行の可否、重複防止、既存BindingとDraftの扱い、管理者認可とRunner・Repository許可、画面の確認・失敗表示を仕様化し、既存の自動設定や認可を変更しない範囲でWebとControl Planeの契約を定める。これは提案であり、現行要件で受入済みの機能ではない。

## Follow-up

- StagingでAPIが新しいBindingを発行できるかは、対象Bindingのstatus・委譲状態・期限、Draft、Runnerと認可の現状が未確認のため未解決。確認や実行には別途対象と操作を明示した許可が必要。
