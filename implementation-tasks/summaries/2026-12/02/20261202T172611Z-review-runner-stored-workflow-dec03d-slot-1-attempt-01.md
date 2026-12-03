# review-runner-stored-workflow-dec03d 実行Summary

- Task: review-runner-stored-workflow-dec03d
- Worker: slot-1
- Attempt: 67cfab21-8ff4-4096-8ac1-008e30faa9ac
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T17:26:11.075Z

## 実行結果

固定版の既存実測と製品呼出元を5ソースについて整理した。保留リソース、権限失効後の再読、再接続を含む実配送などに未照合入力が残るため、調査完了とは判定しない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両固定コミットの存在を確認。Gitはサンドボックス内で一時キャッシュを作れない警告を出したが、参照は成功した。
- git show と既存 parity 資料の読み取り: 固定版ソース、既存試験名、既存の両版実測を確認。今回、新たな実行比較やテスト実行は行っていない。

## Findings

- 報告（未検証）: 前提と要件: 旧版は 84ab9b8、Rust版は f25d5bc。既存実測と今回のソース読取を区別する。正式要件 requirements/05-local-runner.md:119、121 と requirements/12-acceptance-scenarios.md:93 は、同一Runner IDを維持し、新しいSession ID・Execution IDで、安全照合後に再開することを求める。requirements/02-project-access.md:119 はProject権限失効時の安全停止を求める。
- 報告（未検証）: runner-task-ingress-durable.ts: 旧製品呼出元は src/runtime/main.ts → src/execution/runner-task-ingress.ts、Rustの対応する保存結果読取は crates/awop-runner/src/execution/ingress.rs:390。source-behavior-index.tsv:694 と runner-workflow-command-handover.md によれば、永続再受領40条件、同一プロセスの再受領22条件、5段階の結果50件の両方向保存・再読が既存実測済み。同一実行の結果再利用や取消処理中の重複応答に差が記録されている。未照合は保留資源の正規化と、権限失効後の保存結果再読。旧版:308は RELEASE_BLOCKER の有効な heldResources を検証し並べ替える。既存旧試験「live and durable task results reject unsafe held resources and retain their ordering」は空・重複・未知値・不正型・読取不能・不適切な状態を含むが、両版比較の証拠ではない。
- 報告（未検証）: 権限失効の具体的な残入力: runner-task-ingress-durable.ts:411 は started=true、reason=execution-authorization-denied、statusがINTERRUPTEDまたはRELEASE_BLOCKERの結果を失効結果とし、再利用時は拒否結果に変換する。これらの組合せと started=false、別理由、別statusを保存後に再読し、結果状態、再実行の有無、識別子および通知状態を両版で比較する必要がある。Rust ingress.rs:390–418 の保存結果読取だけから同等性は確定できない。
- 報告（未検証）: runner-task-ingress-parsing.ts: 旧製品呼出元は src/execution/runner-task-ingress.ts:272、747、Rust側候補は crates/awop-runner/src/execution/ingress.rs:225 と runtime/execution.rs:348。旧:572–714は受領形式、payload digest、scope、Project／Repository／Task／Execution、Workflow traceの9識別項目を照合する。既存旧試験「accepted command rejects workflow ${field} mismatch before dispatch」「workflow command with matching current envelope reaches the dispatcher」がある。source-behavior-index.tsv:696 は部分照合で、受領メッセージと取消・実行payloadの省略／余分な項目、digest不一致、scopeとtraceの各ID不一致、providerPermissionEnvelopeの有無・不一致、手動統合引数などの両版での入力別結果が残る。Rustの taskKind と旧内部入力の kind は層が異なるため、同一JSONを直接比較しただけでは製品経路の結論にならない。
- 報告（未検証）: task-workflow-results.ts: 旧製品呼出元は src/runtime/cli-task-coordinator.ts、Rustは crates/awop-runner/src/workflow/result.rs:11、execution/ingress.rs:496、transport/task_result.rs:238。runner-workflow-command-handover.md の既存実測では命令30条件で命令内容・操作ID由来の結果ID・受理済み参照が一致し、保存後の段階と13識別項目150条件でも受理・拒否が一致した。保存直前200条件中35条件、実保存50条件中25条件には、開始前完了、異なる実行の証跡、停止確認待ちなどの差がある。旧試験「Verifier resend operation alias does not replace the wire Command identity」「stored stage notification cannot replay into a changed restore generation」「result identity ${stage} Host assigns only current root identity and retains accepted Validation references」、Rust試験「rejects_stage_trace_domain_and_resend_mismatches」が関連する。未照合は通常起動から実際の配送・再接続までの保存効果、IMPACT_REVIEW固有内容、外部入力。検証結果の再送aliasと元のwire Command／Operation ID、既存Validation参照の保持も実配送で確認する必要がある。
- 報告（未検証）: transport-session-guards.ts: source-units.tsv:815 は旧製品の直接呼出経路を確定していない一方、source-behavior-index.tsv:815 は src/runtime/main.ts と Rust crates/awop-runner/src/transport/session.rs:139、206を対応候補として示す。旧:108–126は接続候補の形とclose、:129–145は同一Runner ID・AVAILABLE・再認証不要、:147–215は再認証結果の整合、:218–234はProject／操作／restore generationを検査する。Rustの同箇所ではcredential判定、候補応答、Session ID重複を検査する。形状異常、候補channelの解放、再認証の成否・理由、Project／操作／世代不一致と接続後失効の入力別両版比較は、この資料では確認できない。旧ガードの直接試験参照は source-behavior-index.tsv では0件であり、対応する既存試験名を確定できなかった。
- 報告（未検証）: reconnect-reconcile.ts: 旧製品呼出元は src/runtime/main.ts、Rust側は crates/awop-runner/src/recovery/local.rs:43、runtime/recovery_session.rs:60、recovery/installed_cleanup.rs:206。runner-recovery-and-worker-events.md の既存実測ではJournal22条件のうち7条件でローカル判定に差があり、旧版が止めた旧Execution／Session／世代の未完了記録6条件をRustの照合は通し、現在の追加開始済み命令1条件は逆にRustが止めた。これはローカル判定であり再開成功の実測ではない。同資料は取消後処理の3条件で停止試行回数・待機・受付停止が一致したと記録する。既存旧試験「availability failures return a paused cleanup failure and never report success」は remaining-sources-observed-in-old-cases.tsv:93 に記載される。残る入力は新旧Runner／Session／Execution／世代の組合せ、再開承認前後の権限失効、古い結果の拒否、未完了命令の再実行候補、取消整理とAVAILABLE遷移失敗を含む通常起動経路である。
- 報告（未検証）: 別途確認すべき仕様差: runner-recovery-and-worker-events.md はRustの取消整理失敗記録が失敗段階を保存しないと記述する。requirements/12-acceptance-scenarios.md:99 は画面に失敗段階を示すことを求めるが、資料は画面での表示経路を確定していない。保存欄だけで最終的な画面不具合と断定せず、表示まで追跡する必要がある。

## Follow-up

- 既存の比較資料 runner-workflow-saved-replay.tsv、runner-workflow-replayed-identity.tsv、runner-recovery-and-worker-events.tsv と source-behavior-index.tsv:694,696,733,794,815 を起点に、各未照合入力を固定版の製品経路で両版比較する。
- 通常のRust task receive／resume は既存資料 runner.md:18 でHTTP送信前に停止すると記録されているため、ローカル判定の成功を実配送・再開成功と数えず、経路の前提を解消または未検証として残す。
