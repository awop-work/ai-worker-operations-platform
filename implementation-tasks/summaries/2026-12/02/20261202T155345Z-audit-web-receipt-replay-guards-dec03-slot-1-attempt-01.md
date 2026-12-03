# audit-web-receipt-replay-guards-dec03 実行Summary

- Task: audit-web-receipt-replay-guards-dec03
- Worker: slot-1
- Attempt: 882c170d-5036-4942-89c5-d93d0bd38bd6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:53:45.225Z

## 実行結果

固定版の再送判定を比較した。現在性と権限の主要条件は対応する一方、Rustは命令の識別情報・発行元にも追加条件を課す。通常の呼出順は、指定された読取範囲に呼出元の実装が含まれないため確定できなかった。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/task-assignment/web-self-task-receipt.ts: 固定版の入力、検索、条件、返却値を確認した。
- git show 81a55d6:crates/awop-control-plane/src/browser_task_receipt.rs: 固定版の入力、SQL、条件、返却値を確認した。
- 指定されたparity記録の検索・読取: assignment-web-handover.mdの既存比較と、呼出元・旧テストの索引を確認した。新たな実行検証は行っていない。

## Findings

- 報告（未検証）: 【確認事実：入力と検索】旧版はtransaction、TaskAssignmentChange、generationを受け、projectId・taskId・session.userId・expectedVersionからoperation IDを求め、projectIdとoperationIdでCommandOutboxを一意検索する。ExecutionとそのClaim・Taskを読み込む（26d9455:src/control-server/task-assignment/web-self-task-receipt.ts:16、22–28）。Rustはtransaction、actor、project、task、versionを受け、project・task・actor.user_id・versionのJSON配列のSHA-256からoperation ID、さらにその末尾に-executionを付けたIDを作る。project_idとoperation_idでOutboxを検索し、Execution・Outbox側task_idのTask・Execution側claim_idのClaimを内部結合する（81a55d6:crates/awop-control-plane/src/browser_task_receipt.rs:31–34、81–110）。旧operation ID生成関数の本体は読取範囲外のため、全入力での生成値の同一性は未確認。
- 報告（未検証）: 【確認事実：共通する現在性判定】旧版は命令のgeneration一致と非INVALIDATED、Executionの非INVALIDATED、TaskのIN_PROGRESSと本人への割当、ClaimのACTIVE・未解放・本人への割当を順に検査し、いずれか不成立ならTASK_ASSIGNMENT_CONFLICTを返す（旧ファイル:29–39）。Rustも同じ状態条件をSQLで検査し、成立しない行はStaleを返す。ただしRustのTask結合はOutboxのtask_idを使い、旧版はExecutionに関連するTaskを使う（Rustファイル:90–103、113–119）。
- 報告（未検証）: 【確認事実：Rust固有の追加条件】RustはさらにOutboxのexecution_idが生成したexecution ID、task_idが入力task、expected_task_versionが入力versionと一致し、command_kindがSTART、schema_versionが1、safe_parametersのsourceがWEB_SELF_RECEIPT、actorUserIdが本人であることを要求する。旧関数にはこれらの明示的検査がない（Rustファイル:89–102、旧ファイル:24–39）。条件違反で他の現在性条件が成立する行なら、関数単体では旧版は権限検査に進み、RustはStaleとなる。ただし、そのような行が通常経路で存在可能かは未確認。
- 報告（未検証）: 【確認事実：権限と返却】現在性成立後、両版とも同一project・本人のMembershipがACTIVE、left_atなし、roleがMEMBERまたはPROJECT_ADMINで、同じroleのTASK_RECEIVE権限がenabledであることを確認する。不成立は旧版FORBIDDEN、Rust Denied。成功はDUPLICATEとExecution IDを返す（旧ファイル:40–53、Rustファイル:64–78、113–116）。状態不成立と権限失効が同時なら、両関数とも先に状態不成立を返す。検索結果なしは旧版ok/null、Rust Ok(None)。Rustは内部結合に失敗した場合もNoneとなるが、その状態がDB制約下で存在可能かは未確認。
- 報告（未検証）: 【既存記録】docs/migrations/rust/2026-11-30-parity/assignment-web-handover.md:3、8、13は、旧版で受領済みの要求をRustへ再送した場合のDUPLICATE、両版の順次再送200 DUPLICATE、古い版の要求409を記録している。これは追加ガードの不一致や権限失効の全条件を検証した証拠ではない。source-symbol-uses.tsv:3228は旧呼出元をtask-assignee-repository.ts:270と索引付けし、case-oracles.tsv:2910は状態判定をMembershipより先に行う旧単体試験を個別照合対象としている。

## Follow-up

- 機能全体の分類には、両版の通常呼出元で、自己受領判定・認可・版検査・replay・新規受領の順序と、Stale／Denied／Noneの公開結果を確認する必要がある。呼出元は今回のread_scope外。
- 追加条件が実際の互換差になるかを分類するには、旧版が発行し得るOutboxのexecution_id、task_id、expected_task_version、command_kind、schema_version、source、actorUserIdと、関連行の整合性を確認する必要がある。
