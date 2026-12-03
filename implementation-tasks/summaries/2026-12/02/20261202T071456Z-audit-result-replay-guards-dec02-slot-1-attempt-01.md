# audit-result-replay-guards-dec02 実行Summary

- Task: audit-result-replay-guards-dec02
- Worker: slot-1
- Attempt: 96017d5b-d2c9-4e23-ba4a-c206f319224c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T07:14:56.978Z

## 実行結果

旧試験の指定5箇所をRustの結果受付・再送SQLと照合した。現在Executionの選択とWorkflow再送の期限判定には具体的な条件差がある。一方、依頼された「7ソース」の一覧は契約内で特定できず、7ファイルすべての調査完了とは判断できない。再ビルド、ネットワーク接続、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 固定された旧試験、対象TypeScript、Rustソースおよび指定の過去検証記録を読み取り照合: 実施。新規テストや製品動作の実行は行っていない。既存のworkflow-verification.tsvは別の11シナリオのHTTP・DB記録であり、指定の旧unit試験5箇所に対応するRust実測を示していない。

## Findings

- 報告（未検証）: 観測: command-outbox/command-outbox-repository-mapping.ts:164-183 は旧試験526行のProject一致、createdAt ≤ sentAt ≤ acknowledgedAt、PENDING時の時刻なしを検査する。Rustのrunner_task_command_claim.rs:250は送信時刻を更新し、runner_task_workflow_replay.rs:71はSENTまたはACKNOWLEDGEDを要求するが、同じ保存行の時刻順序検査は当該SQLにない。不正な保存行を製品経路で読んだ場合の結果は未確認。
- 報告（未検証）: 観測: command-outbox/command-replay-identity.ts:28-31,57-61 は旧試験619行の10項目を比較し、command-result-repository-support.ts:202-209 はさらにsafeSummaryを比較する。Rustのrunner_task_plain_result.rs:155-166はProject内で同じ結果IDまたは命令IDを検索し、同じ10項目とsafe_summaryを照合する。Workflow再送はrunner_task_workflow_replay.rs:57-73,103-118,280-285で保存結果と正規化済み内容を照合する。両経路のSQL上の比較は確認できるが、全項目を個別変更したHTTP・DB実測はない。
- 報告（未検証）: 観測: command-outbox/command-result-applicability.ts:178-221,291-303 は旧試験640行の現在Execution、Session、Generation、命令期限および指定された最終sequenceとの重複・欠番を判定する。Rust Workflow再送SQLはrunner_task_workflow_replay.rs:30-76で対応する関連付けと保存sequenceの一致を要求するが、同じlastResultSequenceを入力として受ける判定ではない。重複・欠番の製品上の同等性は、保存済み結果と異なるsequenceを再送する条件で未確認。
- 報告（未検証）: 観測: command-outbox/command-result-authorization.ts:469-504 は現在のClaim内で最大attemptを選ぶ。旧試験771行は旧Claimの終了済みattempt 99と現Claimの実行中attempt 1を置き、後者を採用する。Rustのlease_store.rs:90-95は同じClaim内選択だが、runner_task_workflow_replay.rs:74-76とrunner_task_plain_result.rs:109-111はTask全体の最大attemptを選ぶ。したがって、旧試験の条件ではRustの両結果受付SQLは現Executionを選べず拒否する条件差がある。実HTTP・DBでの発生は未測定。
- 報告（未検証）: 観測: command-outbox/command-result-authorization.ts:547-623 とcommand-result-repository.ts:268-275,444-449 は、旧試験892行のcreate・再読込でreceivedAtではなく現在時刻を使い、現在Leaseと命令の期限を確認する。Rustのrunner_task_liveness.rs:180-200はDBの現在時刻を渡し、Workflow再送SQLのrunner_task_workflow_replay.rs:45-47,71はLease期限の等時点も拒否する。旧試験の『現在Lease期限切れ、命令期限は将来』についてSQL上は一致する。
- 報告（未検証）: 観測: Workflow再送のrunner_task_workflow_replay.rs:24-83は現在Leaseの期限だけを条件にし、同ファイル:222-225はcommand_expiresをNoneにする。これに対し旧認可は命令に保存されたresultLeaseExpiresAtも確認し、Rustの別のlease_store.rs:145-148にもその条件がある。現Leaseは有効だが命令の期限スナップショットだけが期限切れのWorkflow再送は、旧版とRustで異なり得る。実際にその保存状態が到達可能か、後続の検査が拒否するかは未確認。
- 報告（未検証）: 観測: command-outbox/command-result-repository.ts:241-315,419-503 は保存と再読込の両方で認可後に適用可能性を判定する。Rustのrunner_task_liveness.rs:187-215は結果種別に応じて停止結果、Workflow、integration、通常結果に分岐する。旧unit試験のfake DBでの成功と、各Rust製品経路の取引・保存結果が成立することは別である。
- 報告（未検証）: 観測: command-outbox/command-replay-repository.ts:163-173 は未通知命令の状態、同一操作、呼出元から渡された現在Execution・Session・Generationを照合する。Rustのrunner_task_command_claim.rs:109-112,250は取得可能な命令の選択とSENT更新を担う。指定のcommand-claim-scope.tsvは掲載したClaim条件について両版の結果を記録するが、同ファイル全体の再送同一性や拒否時Auditの同等性は示していない。

## Follow-up

- 調査対象の「7ソース」の正確なパス一覧を提示してください。上記は指定試験に直接対応する7つの旧ソースを暫定的に取り上げたもので、依頼対象との一致を確認できていません。
- 未確認条件の判定には、固定版の既存実測記録があれば、Task全体と現在Claimのattempt順序が異なる場合、命令期限のみ切れたWorkflow再送、sequenceの重複・欠番、および不正な配送時刻の各結果を参照する必要があります。
