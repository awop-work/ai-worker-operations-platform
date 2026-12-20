# R2-W09-review-persistence 実行Summary

- Task: R2-W09-review-persistence
- Worker: slot-3
- Attempt: 38ad26ab-7d90-4cbb-8d92-099d650c362f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-19T18:45:22.234Z

## 実行結果

指定された統合差分と未追跡ファイルを読み取り専用でレビューし、受領再判定に3件の問題を確認しました。工程別分析記録と改善提案の採用・結果保存については、確認範囲内で追加の阻害要因を特定していません。Workflowの製品参照版更新とRunnerの新規項目送信は予定済みの後続作業として扱いました。

## 変更Path

- なし

## 検証

- git diff --no-ext-diff --stat および git ls-files --others --exclude-standard（指定パス限定）: phase-2/r2-w09 のcontrol-plane 8758184、workflow 891ec1d、runner c3bba8f、web 55f6be3、spec 62b33e5bからの変更を確認。control-planeのCargo.tomlでprotocol 40ec9cd5への参照を確認しました。
- AWOP-17-13-C5、AWOP-17-16-C3、AWOP-17-18-C7と対応要件・実装・試験コードの静的照合: 受領、認証済み結果受付、採用、Web・CLI承認、Verifier結果の参照まで追跡しました。実行・ビルド・DB操作は依頼範囲外のため行っていません。
- workflow/tests/receipt_database.rs、control-plane/crates/awop-control-plane/src/runner_execution_details/tests.rs、improvement_proposals/database.rs の試験条件確認: 専用DB向けの試験はいずれも明示実行が必要です。試験コードの確認とCoordinatorの検証記録を区別し、今回のレビューで実行成功とは判定していません。

## Findings

- 報告（未検証）: [高・AWOP-17-16-C3] 統合済みの先行Taskが完了しても、後続TaskがWeb・CLIの受領候補から外れます。workflow/src/receipt_conflict_snapshot.rs:325-345,407-440,591-599 は直接受領時だけ先行Taskの完了による版差を許容します。control-plane/crates/awop-control-plane/src/runner_task_candidates.rs:250-255,318-336 と workflow/src/runner_task_read.rs:153-175 は厳密一致の has_current_clearance を使い続けます。workflow/tests/receipt_database.rs:785-829 の完了直後の状態では直接受領が成功しても、候補取得では旧版との差で除外されます。requirements/07-conflict-and-gates.md:190-196、12-acceptance-scenarios.md:216 に照らし、候補と直接受領で現在の競合判定を共有し、完了前後の両経路を同じDB状態で検査する必要があります。
- 報告（未検証）: [高・AWOP-17-16-C3] 新しい版IDでマップが確定すると、同じノードが維持されても最新状態での再判定に進めません。workflow/src/receipt_conflict_snapshot.rs:452-481,591-593 は task_impacts が保持する旧 map_version_id を直接結合し、その版がCURRENTであることを要求しています。旧版がSUPERSEDEDになり、新版に同じノードが存在する場合も拒否します。control-plane/crates/awop-control-plane/src/browser_map_history.rs:83-95 はこの版管理を扱っています。workflow/tests/receipt_database.rs:638-651,769-771 は既存行の版番号だけを更新するため、この条件を検出できません。requirements/07-conflict-and-gates.md:192、08-maps.md:165-179 に従い、ノードと根拠の対応を新版で確認できる場合は再判定し、対応が不明な場合は保留する検査が必要です。
- 報告（未検証）: [中・AWOP-17-16-C3] 影響不明という判定が受領処理で失われ、追加調査が必要なことを利用者に伝えられません。workflow/src/conflict_semantic.rs:74-110,225-228 は不完全な解析をNEEDS_REVIEWと判定しますが、src/receipt_conflict_snapshot.rs:559-579 はNoConflictとの比較で真偽値に変換し、src/claim_reservation.rs:197-203 で一律にIneligibleとなります。control-plane/crates/awop-control-plane/src/task_receipt.rs:173-176 が返す解除条件は候補の更新だけです。workflow/tests/receipt_database.rs:763-780 も拒否だけを確認しています。requirements/07-conflict-and-gates.md:104-108,120-124,196 とC3の受入条件に沿って、調査が必要な判定を既存の調査・保留処理まで引き継ぎ、通常の競合待ちと区別する必要があります。
- 報告（未検証）: [確認済み・AWOP-17-13-C5] control-plane/crates/awop-control-plane/src/runner_task_liveness.rs:176-181,230-239,275、runner_task_workflow_replay.rs:89-146、runner_execution_details.rs:17-95 では、認証・原文ダイジェスト照合後、受理結果と分析記録を同じトランザクションで確定します。20261221010000_execution_details/migration.sql の主キー・外部キーと定型コード制約、再送時の原文照合、旧実行拒否、保存失敗時のロールバック試験を確認しました。分析表に担当者列はありません。Runner側の送信保留は runner/crates/awop-runner/src/transport/task_result.rs:305-314 と spec/implementation-tasks/EXECUTION_ORDER.md:111 の方針に一致します。
- 報告（未検証）: [確認済み・AWOP-17-18-C7] control-plane/crates/awop-control-plane/src/improvement_proposals/adoption.rs:123-205 と20261221020000_improvement_adoption/migration.sql は、管理者権限、提案行ロック、採用と依頼の同時確定、採用者・操作の一意性を保ちます。request_approval.rs:77-92、request_cli_approval.rs:240-265 は採用情報をWorkflowへ渡します。improvement_proposals/results.rs:55-121,126-214 は承認版とTask・実行・発行コマンド・確定証跡を照合し、通常のVerifier結果を再利用します。非公開会話を結果に含めず、失敗・未実行を成功として返さない試験を確認しました。新しい循環依存や独立した結果保存経路は確認していません。

## Follow-up

- 受領候補、直接受領、担当Taskの着手可否を同じ条件で比較し、先行Task完了、別IDのマップ確定、影響不明の各ケースを専用DBで確認してください。
- 改善提案の一貫した利用経路は後続の統合確認で補ってください。improvement_proposals/adoption.rs:109-120 は初回会話を保存しますが、通常の request_conversation_write.rs:143-145 が行う送信処理は呼びません。improvement_proposals/database.rs:194-240,352-426 は契約案を内部関数へ直接渡し、計画と発行コマンドをSQLで用意しています。未送信メッセージの明示的な再送から通常の計画・受領・検証までの連続動作は、この試験だけでは確認できません。
- Protocol本体とOpsには個別の読取パスが指定されていないため、内部実装とCIでの必須DB試験の実行状況は未確認です。製品参照版の更新後に、予定済みの統合検証と併せて確認してください。
