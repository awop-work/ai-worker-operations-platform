# portproof-protocol-callers 実行Summary

- Task: portproof-protocol-callers
- Worker: slot-2
- Attempt: 2f9f3d03-bd62-4cbb-9874-2ea734d9f221
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-30T11:33:20.042Z

## 実行結果

11c5bc6 の runner-api 公開経路から、受領、Progress、Result、応答、lease に関わる主要な意味規則を 529b060 の Rust 実装と静的に照合した。対応実装とテスト上の未検査条件を確認したが、公開関数全体の列挙と各関数の照合は完了していない。

## 変更Path

- なし

## 検証

- git ls-tree、git show、git grep による 11c5bc6 および 529b060 の指定範囲の静的確認: 実行。テストや実装は実行していない。Git は一時キャッシュを作成できない警告を出したが、各コマンドは対象ソースを返した。

## Findings

- 報告（未検証）: 公開経路: 11c5bc6 の runner-api/index.ts:10-30 は internal-api-contract と複数の runner モジュールを再 export し、runner-api/runner-protocol-contract.ts:171 以降は finalizer、conversation、initial analysis、CLI task の関数を名前付きで再 export する。以下の行番号は旧実装が 11c5bc6、Rust と fixture が 529b060 のもの。
- 報告（未検証）: Progress: compareRunnerInitialAnalysisProgressReports（runner-api/initial-analysis-transport.ts:176-209）は binding が変われば new、同一 binding で残りの identity が変われば拒否、sequence 増加は new、減少は拒否、同一 sequence は phase と FAILED の reasonCode が一致するときだけ replay。Rust の compare_initial_analysis_progress（crates/awop-protocol/src/rules/runner/mod.rs:163-206）にも同じ分岐がある。Rust のテスト同ファイル:246-269 は replay、増加、stale、内容変更を検査するが、binding 変更、他の identity 変更、FAILED reasonCode の差はそのテストで検査していない。parseRunnerInitialAnalysisProgressReport の phase と reason の組合せは旧:139-173、Rust:76-160、fixture conformance/v1/runner.jsonl:9-12 と Rust テスト mod.rs:218-244 にある。
- 報告（未検証）: 初期分析 Result: compareRunnerInitialAnalysisCommands と parseRunnerInitialAnalysisResultForCommand、および後者の validateRunnerInitialAnalysisResultAgainstCommand 別名（runner-api/runner-initial-analysis-contract.ts:390-433）は binding を重複判定の境界とし、複数の identity、base、期限、capabilities を照合する。Rust の analysis.rs:192-212 は同様の compare と result 照合を提供する。analysis.rs:218-244 と conformance/v1/runner.jsonl:16 は単体 command/result fixture を扱うが、同テストは二つの照合関数を呼ばず、個別フィールド不一致や replay を検査していない。
- 報告（未検証）: CLI Task 受領: compareRunnerCliTaskRequests（runner-api/runner-cli-task-contract.ts:541-570）は operationId が異なれば new、同一なら action と identity を照合し、RESUME は previousExecutionId も一致した場合に replay とする。Rust task_cli.rs:72-110 は同じ identity と action、previousExecutionId を比較する。parseRunnerCliTaskResultForRequest と別名 validateRunnerCliTaskResultAgainstRequest（旧:573-592、Rust task_cli.rs:112-119）は request/result の identity と action を照合する。parseRunnerCliTaskNotificationForResult と別名 validateRunnerCliTaskNotificationAgainstResult（旧:723-743、Rust:137-150）は REJECTED result を拒否し、identity と executionId を照合する。Rust ソース検索ではこれら三つの関数のテスト呼出しは見つからず、各 identity の不一致と RECEIVE/RESUME の replay は未検査として扱う。
- 報告（未検証）: 受領可能状態: parseRunnerCliTaskReadResult と parseRunnerCliTaskReadResultForRequest、および各 assignment/validate 別名（runner-api/runner-cli-task-contract.ts:1100-1142、1167、1222-1248）は RECEIVABLE なら canStart=true、reasonCode なし、未達条件なしを要求し、request と result の operation、利用者、project、runner、binding、session、generation、client を照合する。Rust task_cli.rs:162-208 は状態規則と同じ照合フィールドを実装する。Rust ソース検索では read-result-for-request のテスト呼出しを確認できなかった。
- 報告（未検証）: Finalizer Result と応答: parseRunnerFinalizerResultForCommand と別名 validateRunnerFinalizerResultAgainstCommand（runner-api/runner-finalizer-contract.ts:500-535）は identity を照合し、成功時は COMMIT/PUSH/DRAFT_PR ごとの target と completion も照合する。Rust finalizer.rs:192-225 は同じ三分岐を持つ。Rust テスト同:317-341 は COMMIT 一致と branch 不一致を検査するが、PUSH、DRAFT_PR と各 identity 不一致はこのテストで検査していない。
- 報告（未検証）: Finalizer 受領・ack: parseRunnerFinalizerClaimRequestForSession、parseRunnerFinalizerClaimResponseForRequest、parseRunnerFinalizerDeliveryRequestForSession、parseRunnerFinalizerDeliveryResponseForRequest と対応する validate 別名（runner-api/runner-finalizer-contract.ts:787-813、815-849、919-932）は session binding を照合し、delivery response は operationId と resultId も要求する。Rust finalizer.rs:237-297 に対応があり、同:335-341 は ACCEPTED と resultId 不一致を検査する。DUPLICATE、REJECTED、session と operationId の不一致は同テストで未検査。claimExpiresAt の正規時刻について旧:775-783、Rust テスト:343-350 は有効閏日と無効日を検査するが、現在時刻との期限切れ判定を示すものではない。
- 報告（未検証）: Conversation の重複・Result・ack: compareRunnerConversationCommands（runner-api/runner-conversation-contract.ts:1725-1747）は idempotencyKey が同じ場合 identity と正規化 payload の一致を要求する。parse/validateRunnerConversationResultForCommand と delivery 関連の別名（旧:1750-1795、1935-1942、2050-2055）は identity、操作固有の questionId、decision、digest 等を照合する。delivery response は ACCEPTED/DUPLICATE と REJECTED で resultId/reasonCode の有無が異なり、ForCommand は operationId と idempotencyKey を照合する（旧:1945-2047）。Rust 対応は conversation_delivery.rs:170-297。各分岐の Rust テスト網羅は今回確認できていない。
- 報告（未検証）: Lease: 旧 parseTaskTransportMessage／parseTaskTransportIngressMessage は payload.kind が外側 kind に一致することを要求し、heartbeat と payload.kind=lease を例外として許す（runner-api/task-transport.ts:550-565、666-687）。Rust task_transport.rs:254-282 は scope の組合せとこの例外を実装し、同:467-473 は scoped heartbeat lease の受理と taskId 欠落の拒否を検査する。529b060 の task_lease_check.rs:6-11 は新しい request/proof の schema 検証であり、同:19-57 は必須項目と validForMs の境界を検査する。requestId の相互照合や経過時間による有効期限の判定はこれら二つの関数には含まれず、旧 commit の公開 lease-check 関数との移植同等性を主張する根拠にはならない。
- 報告（未検証）: 登録時刻: parseRunnerRegistrationCredentialEnvelope（runner-api/runner-protocol-contract.ts:115-145）は正規化時刻を要求し、expiresAt が issuedAt 以下なら拒否する。529b060 の crates 内検索では同名の Rust parser を確認できなかった。transport.rs:238-244 の別契約に issuedAt/expiresAt の順序検査はあるが、登録 envelope 全体の対応実装とは確認できない。Rust fixture/test も未特定。

## Follow-up

- 残る公開 export を網羅し、decision answer、request intake、remote cancel、checkpoint、transport、internal API などの各意味関数について旧実装・Rust 対応・fixture/test・未検査条件を個別に照合する。
- Conversation と登録 envelope の Rust 対応およびテストの有無を引き続き確認する。現時点で未特定を実装欠落と断定しない。
