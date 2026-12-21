# R2-W10-multi-receipt-review 実行Summary

- Task: R2-W10-multi-receipt-review
- Worker: slot-1
- Attempt: 27b1adff-f66c-45c2-ab2e-602688380e16
- Outcome: completed
- Execution Repository: workflow
- Updated At: 2026-12-20T18:18:29.012Z

## 実行結果

phase-2/r2-w10 の ad5c80e1e3ad からの変更15ファイルを静的レビューしました。初回受領の一括保存と対象別の検証照合は確認できました。再送、再開、途中失敗からの復旧、完了判定に修正が必要な8件があります。

## 変更Path

- なし

## 検証

- git branch --show-current: phase-2/r2-w10 を確認。
- git diff --stat ad5c80e1e3ad -- src tests Cargo.toml Cargo.lock: src 14ファイルと tests/receipt_database.rs の変更を確認。Cargo関連の差分なし。
- git ls-files --others --exclude-standard -- src tests: 対象内の未追跡ファイルなし。
- git diff --no-ext-diff ad5c80e1e3ad -- src tests: 全変更を読み、受領、予約、取得、再開、検証、完了の呼び出し先および既存試験と照合。
- rg -n --heading / nl -ba -w1 による静的照合: 指定されたC24・C4・C21・C22、要件、設計、前回Summary、Workflowの関連処理、Control Planeの移行SQLと公開された読取対象、Protocolの作業場所生成規則を確認。契約に従いビルド、テスト実行、DB操作、外部接続は行っていません。

## Findings

- 報告（未検証）: [高] 単一対象の再送で権限と予約の再確認を省略します。src/receipt_workflow_start.rs:151-160 は対象1件なら初期STARTと未解放予約がそれぞれ0件でも成功します。src/web_receipt.rs:104-137 と src/runner_receipt.rs:89-119 では、この結果を使って再送を成功扱いにします。受領後にリポジトリのRunner許可を取り消した場合や予約を解放した場合も、Workflow単体では重複受領として返せます。既存の単一形式を維持しつつ、再送時には現在の担当者、Runner許可、対象に対応する有効な予約と基準SHAを別途照合してください。C24の権限確認と単一経路の維持に関わります。
- 報告（未検証）: [高] 回答待ちを未回答のまま再開できます。src/resume_persistence.rs:277-317 は answer が指定された場合にだけ answered_decision を照合します。tests/receipt_database.rs:1532-1587 では担当者の回答待ちを作り、回答記録を用意せず None で再開成功を期待しています。src/receipt_waiting_admission.rs:55-63 の解除条件とも一致しません。担当者の判断を要求する待機理由では、同じ実行・本人・Runnerに属する未使用の回答を必須にし、回答の消費と再開を同じトランザクションで確定してください。requirements/04-workflow.md:95,247 に反します。
- 報告（未検証）: [高] 片方の実装完了後に中断すると、通常の再開対象から外れます。src/execution_result/implementation.rs:367-389 は最初の結果でTaskだけをVERIFYINGに進め、残る対象のためにExecutionをIMPLEMENTINGに保ちます。src/task_state_store.rs:58-74 の待機遷移はステージを同期しません。src/resume_persistence.rs:59,141-153 は両者の一致を要求するため、この状態では再開用の全予約照合まで到達できません。複数対象に限り、当該実行の遷移履歴と対象別の発行状況で説明できるステージ差を認めるか、待機遷移時に同期してください。既存の同期例は src/execution_result/replan.rs:267-281 です。
- 報告（未検証）: [高] 復元世代の更新後、複数対象の実行を再開できません。src/restore_workflow.rs:52-58,112-115 は旧世代のSTARTとExecutionをINVALIDATEDにします。src/resume_persistence.rs:60-61 は復元されたExecutionを再開候補に含めますが、同:132-140 から呼ぶ src/receipt_workflow_start.rs:187-194 は旧STARTのINVALIDATEDを一律に除外します。復元後の照合が済んでも新しい実行を作れません。復元専用の照合では旧命令を履歴証跡として検証し、現世代の本人・予約・Runner・再開条件を確認して新規発行してください。旧命令の再配送は禁止のまま維持します。requirements/12-acceptance-scenarios.md:256-262 とC24に関わります。
- 報告（未検証）: [高] 追加対象の検証不合格から自動修正へ進めません。src/receipt_workflow_start.rs:291-319 は追加STARTのパラメーターに command を保存し、Workflow本体を別の証跡に保存します。既存の src/execution_result/replan/implementation.rs:37-43,75-107 は実行全体の最初のSTARTを取得し、Workflowがインラインでなければ client を要求します。さらに同:215-219 は対象別の範囲をTask全体の範囲と比較します。どちらのSTARTが選ばれても複数対象の修正再開が拒否され得ます。対象の発行証跡から初期STARTを特定し、追加形式のCLIと対象別範囲を照合してください。requirements/04-workflow.md:237-239 の同一Taskでの修正継続に関わります。
- 報告（未検証）: [高] 再開前に片方の変更あり検証が完了していると、再開後の同じ変更を再検証できません。src/resume_persistence.rs:334-380,398-403 は全対象を新しい実行で再開始します。src/execution_result/implementation.rs:361-366 は旧Snapshotを失効させますが、VERIFIEDのTask Impactは残ります。src/execution_result/snapshot/impact_invalidation.rs:32-48,115-125 は内容が同じ場合に旧証跡を維持し、src/execution_result/snapshot.rs:217-246 は新しい実行の証跡だけを要求するため拒否します。再開時または再検証開始時に、旧実行の検証済みImpactを対象別に再検証可能な状態に戻してください。C24・C21の現実行の根拠を使う条件に関わります。
- 報告（未検証）: [高] 先に変更なしと判定した対象が再開後に変更ありになると、検証が保留されたままになります。src/execution_result/snapshot.rs:288-299 は変更なしの対象のPLANNED Impactを削除して証跡へ退避します。src/resume_persistence.rs:334-380 は全対象を再開始しますが、この計画を復元しません。再開後に対象へ変更が生じると src/execution_result/snapshot/impact_context.rs:77-87 で計画0件となり、src/execution_result.rs:424-440 はレビュー命令も継続証跡も作らず戻ります。全対象の再開始時に旧実行の退避済み計画を照合して対象別に復元するか、再計画へ進めてください。C24の途中失敗からの再開と完了条件に関わります。
- 報告（未検証）: [中] 完了時の予約解放が一部だけでも成功します。src/claim_reservation.rs:248-273 で対象別予約を作成する一方、src/execution_result/implementation.rs:327-347 の予約確認は各実装結果の受理時だけです。その後に片方の予約がREVIEWへ移った状態で最後の評価結果が届くと、src/execution_result/done/reflection.rs:383-391 はHELDの予約が1件でも解放できれば成功します。src/receipt_conflict_snapshot.rs:524-539 は全対象の同時解放を要求するため、DONEなのに後続受領が止まる状態が成立します。完了トランザクションで対象集合と解放した予約のリポジトリ・範囲・基準SHAを照合し、不足時は完了を確定しないでください。

## Follow-up

- 修正後の専用DB試験では、単一対象の権限取消し・予約解放後の再送、未回答の再開拒否、片方の実装完了後の待機、復元世代更新後の再開を確認してください。
- 複数対象の片方だけが検証不合格になる場合、変更あり・変更なしの各判定後に中断した場合、完了直前に片方の予約が失効した場合を追加してください。tests/receipt_database.rs:1672-1751 の新規試験では両対象の変更有無を同じ値に固定しており、異なる結果と中断の組合せは未確認です。
- 初回保存の途中失敗、同時受領、同時取得は専用PostgreSQLで確認してください。静的には src/claim_reservation.rs:234-282 のセーブポイント、src/task_command_claim.rs:205-222 の行単位ロック、既存移行SQLのClaim・Lease・実行別sequenceの一意制約を確認しました。実際の競合結果とロールバックは未検証です。
