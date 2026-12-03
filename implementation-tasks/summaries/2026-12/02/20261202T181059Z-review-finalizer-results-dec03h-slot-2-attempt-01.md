# review-finalizer-results-dec03h 実行Summary

- Task: review-finalizer-results-dec03h
- Worker: slot-2
- Attempt: 6031c912-8465-4126-9036-def60d03ae10
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:10:59.932Z

## 実行結果

固定版 26d9455 と 81a55d6、および既存比較記録を照合した。公開配送の一部条件では一致し、保存済み結果が不整合な場合には応答差がある。4ソースの公開関数とRust側の個別対応は部分的に未検証であり、解消に必要な確認を示した。

## 変更Path

- なし

## 検証

- git ls-tree / git show / git grep 26d9455 と 81a55d6、および既存比較記録の読み取り: 完了。実装、テスト、DB操作、外部接続は行っていない。Gitは一時キャッシュを作成できない警告を出したが、指定オブジェクトの読み取り結果は取得できた。

## Findings

- 報告（未検証）: 【一致・公開結果配送】既存比較 finalizer-delivery-replay-and-audit.tsv では、COMMIT・PUSH・DRAFT_PRの同一結果再送は両版とも初回 ACCEPTED、再送 DUPLICATE。別の結果IDでは両版とも OPERATION_RESULT_MISMATCH。これは記載された配送条件の一致であり、各公開関数の全分岐の一致を意味しない。Rust側の配送・重複判定は 81a55d6:crates/awop-control-plane/src/runner_finalizer_queue.rs:366、保存結果比較は同:415。
- 報告（未検証）: 【差・保存済み結果の不整合】同比較記録では、COMMITの保存済み照合値列だけが変わった場合、旧版は REJECTED／OPERATION_RESULT_MISMATCH、Rustは 503／FINALIZER_COMMAND_QUEUE_UNAVAILABLE。保存済み結果ID列だけが変わった場合、旧版は DUPLICATE、Rustは同じ503。Rustは保存payload内のID・digestと列の整合性を先に検査する（81a55d6:crates/awop-control-plane/src/runner_finalizer_queue.rs:415）。原因となる保存状態の発生頻度は未確認。
- 報告（未検証）: 【Commit結果・部分照合】26d9455:src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts の公開関数は validateFinalizerCommitResult:331、createFinalizerCommitResultProjection:421、reconcileFinalizerCommitResult:461、requestFinalizerCommitReconciliation:509、classifyFinalizerCommitCommandDuplicate:523、createFinalizerCommitResultReconciler:641。旧製品側では finalizer-production-composition.ts:500 がprojectionを利用し、finalizer-push-pr-sequencing-contract.ts:567 がreconcileを利用する。比較台帳 source-units.tsv:601 はRust候補 runner_finalizer_automatic.rs:191 を挙げる一方、この単位の個別担当は未確定としている。配送時の一致をこれら全関数の一致と判定する根拠はない。
- 報告（未検証）: 【Push・PR結果・部分照合】26d9455:src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts の公開関数は validateFinalizerPushResult:407、validateFinalizerDraftPrResult:435、reconcileFinalizerPushResult:622、createFinalizerPushResultProjection:628、reconcileFinalizerDraftPrResult:633、createFinalizerDraftPrResultProjection:639、requestFinalizerPushReconciliation:644、requestFinalizerDraftPrReconciliation:648、computeFinalizerPushCommandPayloadDigest:659、computeFinalizerDraftPrCommandPayloadDigest:664、computeFinalizerPushPrCommandPayloadDigest:669、classifyFinalizerPushCommandDuplicate:735、classifyFinalizerDraftPrCommandDuplicate:740、createFinalizerPushPrResultReconciler:775。旧 safety-audit.ts がこのモジュールを参照し、同ファイル:812で結果種別に応じた照合を行う。Rustでは runner_finalizer_queue.rs:105,153,157 にdigest処理、同:366に配送があるが、各関数の意味的な対応は未確定。source-units.tsv:604 も部分照合としている。
- 報告（未検証）: 【段階の順序・部分照合】26d9455:src/control-server/workflow/finalizer/finalizer-push-pr-sequencing-contract.ts の公開関数は validateFinalizerPushCommand:609、createFinalizerPushCommand:715、createFinalizerDraftPrCommand:742、validateFinalizerDraftPrCommand:772。旧製品の finalizer-settings-execution.ts:315 は後続命令を生成する。Rustの対応候補は 81a55d6:crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:202,317,419 と runner_workflow_finalizer_recovery.rs:247。既存 finalizer-delivery-replay-and-audit.tsv は成功結果を配送した条件で両版の段階状態が一致する一方、処理済み命令の反映時点が異なることを示す。無効設定、不完全な先行結果、古いSnapshotなどの全分岐は未照合。
- 報告（未検証）: 【安全判定・監査・部分照合】26d9455:src/control-server/workflow/finalizer/finalizer-safety-audit.ts の公開関数は evaluateFinalizerGitOperation:280、createFinalizerGitOperationAuditInput:424、createFinalizerSafetyAuditBoundary:594。旧版はforce pushとmergeを拒否し、リモート操作前に監査入力を検証する（同:295、:606）。旧製品 finalizer-settings-execution.ts:363 がboundaryを生成する。既存配送比較では、既存監査があるCOMMITの2条件で両版とも再送 DUPLICATE、監査件数1だが、これは拒否分岐や新規監査の全条件の一致を示さない。source-units.tsv:606 はRustの個別担当を未確定としている。
- 報告（未検証）: 【比較資料の範囲】docs/migrations/rust/2026-11-30-parity/runner-finalizer-results.md はRunnerの別固定版を対象にした比較であり、Control Planeの4ソースの直接的な同値性の根拠にはできない。

## Follow-up

- 関数単位の未検証を解消するには、固定版の旧製品入口から各公開関数の到達経路を追い、Rustの対応するparser・段階継続・配送・監査処理を特定する。その上で、同一入力による応答、保存状態、監査、外部操作回数を比較する。
- 優先条件は、CommitのSnapshot・内容不一致と通知喪失、Push／PRのID・digest・結果不一致と通知喪失、先行段階未完了・古いSnapshot・無効設定、force push／merge拒否、監査入力不正・監査書込み失敗。既存 case-oracles.tsv の対象テストは比較条件の候補として利用できる。
