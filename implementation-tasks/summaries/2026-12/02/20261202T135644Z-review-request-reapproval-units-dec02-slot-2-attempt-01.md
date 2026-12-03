# review-request-reapproval-units-dec02 実行Summary

- Task: review-request-reapproval-units-dec02
- Worker: slot-2
- Attempt: bd67f6f5-9623-4d44-92fa-694407e064ed
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:56:44.216Z

## 実行結果

旧版 26d9455 と Rust 版 81a55d6 の既存比較を利用者操作ごとに照合し、対象7ファイルの根拠と未判定条件を記録した。両版の差として、再承認の監査件数、承認待ち中の別案、草案差し戻し後の命令と配送を確認した。既存試験は再実行していない。

## 変更Path

- なし

## 検証

- reapproval-contract.ts: classifyTaskContractChange、createTaskContractReapprovalWaitingInfo: 再承認提案で目的と制約を同時変更すると、旧版は再承認対象の変更1件、Rust request_contract_reapproval.rs:171・request_contract_reapproval_audit.rs:99 は全変更2件を監査に記録した。6条件とも両版で依頼は承認待ち、契約は第2版、タスク待機要求は2件。根拠: docs/migrations/rust/2026-11-30-parity/contract-reapproval-audit.md。
- reapproval-default-ports.ts: createPrismaTaskContractReapprovalTaskReader、createPrismaTaskContractReapprovalWaitingEventPort、defaultAuditPort: 再承認提案の公開サービスからDBまでの比較では、実行中タスク2件の待機要求と監査を両版で保存し、同じ案の再送で件数を増やさなかった。Rust側は request_contract_reapproval_audit.rs:48 の write_events。保存済み待機監査が食い違う状態で再送した場合の旧版とRust版の挙動は未判定。根拠: contract-reapproval-audit.md。
- reapproval-input.ts: parseInput、chooseAlias、chooseIdentifierAlias: 再承認提案で期待依頼版が違う場合、説明項目だけの変更、承認済み内容と変更がない場合は、既存48組の比較で両版とも保存しなかった。Rust側の受付は request_contract_reapproval.rs:65 の propose、同:72 の prepare。旧ライブラリ入力の別名を両方指定して値が衝突する条件について、同じ境界でのRust比較は未判定。根拠: contract-reapproval-audit.md。
- reapproval-persistence.ts: appendVersion、readPendingReapprovalVersion、readAffectedTaskIds、appendAudit: 承認待ち第2版の後に別案を同じ期待依頼版で提案すると、旧版は8条件で第3版と監査を追加し、Rust request_contract_reapproval.rs:258 は競合として第2版を維持した。同案再送では両版とも版と監査件数を増やさないが、タスク終了後の6条件では旧版が現在の実行中タスク、Rustが第2版作成時の対象2件を返した。画面から別案を連続提出できるかは未確認。根拠: contract-reapproval-audit.md、reapproval-pending-replays.tsv。
- contract-draft-contract.ts: ContractDraftRecord、ContractDraftRepositoryError、ContractDraftReturnInput: 依頼者が承認待ち草案を確認中に戻す操作は、両版ともHTTP 200で依頼をCLARIFYINGにし、草案行はDRAFTで残った。Rustの次の命令に含める草案の読取は request_conversation_intake.rs:74。旧契約のエラー種別・フィールドが、草案の版競合時に利用者へどう対応するかは同一条件で未判定。根拠: request-intake-draft-handover.md。
- contract-draft-repository.ts: save、readCurrent、submitForApproval、returnToClarifying: PATCHで差し戻した後の質問では旧 readCurrent（同:1131）は草案を除外する一方、Rust request_conversation_intake.rs:74 は残存DRAFTを命令に含めた。旧版で発行・受領済みの命令をRust切替後に配送した6条件は初回・再送とも409で結果保存なし。本文または照合値の不整合では旧同:689 は503、Rustは命令を保存した。専用返却処理でRETURNEDにした場合は両版とも草案を除外した。根拠: request-intake-draft-handover.md。
- request-conversation-store-contract.ts: stableRequestConversationJson、requestConversationStoreFailureCode、RequestConversationOperationStore: 適用済み会話結果100組の再提出では両版の保存済みハッシュが全件一致し、70組を重複、30組を競合と判定した。Rust側の同一性条件は runner_conversation_delivery.rs:238。元のWeb投稿の同じキーによる再送も、保存済み命令とメッセージ各1件を維持し、別本文は409となった。Rustの認証済み配送をVPSで実行した結果は未確認。根拠: runner-conversation-result-replay.md、request-history-reads.md。

## Findings

- 報告（未検証）: 再承認が必要な契約変更にはRequesterの再承認が必要で、実行中タスクの待機はApprovalを参照するBlockerで扱う（requirements/07-conflict-and-gates.md:168,202,284）。既存比較はサービスとDBの差を示すが、全差について画面上の再現可能性までは確認していない。
- 報告（未検証）: 固定版の両コミットはローカルに存在する。作業ツリーのHEADは固定版と異なるため、旧・Rust実装の参照にはそれぞれ指定コミットを使用した。
- 報告（未検証）: 既存比較の観測範囲を超える入力別名、草案エラー表示、破損済み待機監査の再送は移植済みと判定していない。

## Follow-up

- なし
