# review-supervisor-request-routing-dec02 実行Summary

- Task: review-supervisor-request-routing-dec02
- Worker: slot-2
- Attempt: 3670e70d-104c-4358-8c87-94b602d46dcc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:10:31.078Z

## 実行結果

5ファイルの実行時exportと、Request会話の選択・投入・結果受入に関係するRust側を照合した。両固定版の旧ファイルは同一。Rustには対応する通常経路があるが、旧Supervisorの独立した契約・再送・Claim後選択まで同等とは判定できない。ファイル別の残比較事項をvalidationに記載した。既存試験とDBは再実行していない。

## 変更Path

- なし

## 検証

- 固定版のgit showと既存source-snapshot-inventory.tsv、source-units.tsvの照合: 26d9455と81a55d6で対象5ファイルの内容は同一。以下の旧ソース行は26d9455、Rustソース行は81a55d6を示す。
- requester-runner-supervisor-admission.tsのexport・認可照合: 実行時export: isPlainRecord、isPort、parsePreparedDispatch、authorizeSnapshot、authorizationInputFromPrepared、preparedDispatchFromCommand、normalizeAuthorizationDecision、reauthorizeCommand（src/control-server/request/supervisor/requester-runner-supervisor-admission.ts:192,205,360,516,541,567,595,652）。旧は入力を閉じ、Project、所有者、Runner、Binding、Generationを検査し、状態に応じWAITINGを返す（同:249,360,460,485,516）。Rust通常経路は所有Requestと権限をロック・検査し、所有者のBindingとRunner状態を読む（crates/awop-control-plane/src/request_conversation_write.rs:226,288、conversation_target.rs:11）。残比較: 旧の明示Runner指定と再認可の全拒否条件、復元世代変更時の結果を同一入力で照合する必要がある。
- requester-runner-supervisor-contract.tsのexport・契約照合: 実行時exportは、接頭辞REQUESTER_RUNNER_SUPERVISOR_付きのSCHEMA_VERSION、CONTRACT_VERSION、COMMAND_KINDS、RESULT_KINDS、WAITING_REASONS、REQUIRED_ACTIONS、FAILURE_CODES、INPUT_INVALID_CODE、UNSUPPORTED_SCHEMA_VERSION_CODE、AUTHORIZATION_DENIED_CODE、RUNNER_UNAVAILABLE_CODE、RESULT_STALE_CODE、RESULT_DUPLICATE_CODE、RESULT_PAYLOAD_MISMATCH_CODE、RESULT_OPERATION_UNKNOWN_CODE、RESULT_CONTEXT_MISMATCH_CODE、RESULT_INVALID_CODE、SEND_FAILED_CODE、およびisRequesterRunnerSupervisorContractError、failRequesterRunnerSupervisorContract、parseRequesterRunnerSupervisorCommand、parseRequesterRunnerSupervisorResult、createRequesterRunnerSupervisorCommand、createRequesterRunnerSupervisorResult、hasMatchingRequesterRunnerSupervisorContext（src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:28,166,399,856,890,971,1048,1155）。Rust通常経路は別のRUNNER_CONVERSATION_COMMANDを生成・検証する（crates/awop-control-plane/src/request_conversation_write.rs:532、runner_conversation_delivery.rs:231）。残比較: 独立した旧Command/Resultの閉じた形、version、エラー、context一致をRustの公開契約と個別照合すること。通常経路の存在だけでは旧exportの同等性を示せない。
- requester-runner-supervisor-dispatch.tsのexport・投入照合: 実行時export: mapOperationValidationError、createRequesterRunnerSupervisorDispatcher（src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:74,205）。旧は認可・待機後にCommandを作り、operation identity、送信失敗、pending replayを扱う（同:218,277,294,321,357）。Rust通常経路はRequest会話CommandをPENDINGとしてDB投入し、競合を拒否する（crates/awop-control-plane/src/request_conversation_write.rs:490,532,539）。残比較: 旧のメモリ内pending・失敗後再送抑止・再認可と、Rustの永続投入から配送までの同一条件の結果。
- requester-runner-supervisor-result-ingress.tsのexport・結果照合: 実行時export: validateRequesterRunnerSupervisorResult、createRequesterRunnerSupervisorResultIngress（src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:82,141）。旧は重複、context、typed proposalのserver snapshotを検査し、clarifying/draft repositoryに保存する（同:205,237,293,316）。Rust通常経路は保存済みCommand、Runner/session/generation、結果の重複、現在のmembership・bindingを検査し、stale、mismatch、conflict等を返す（crates/awop-control-plane/src/runner_conversation_delivery.rs:191,231,237,276）。残比較: typed・legacy proposal、書込前拒否と曖昧な保存失敗、結果の再実行を各保存状態まで照合すること。
- supervisor-routing.tsのexport・選択照合: 実行時exportは接頭辞SUPERVISOR_ROUTING_付きのINPUT_INVALID_CODE、PROJECT_SCOPE_VIOLATION_CODE、RUNNER_MISMATCH_CODE、ASSIGNEE_REQUIRED_CODE、CLAIM_UNAVAILABLE_CODE、およびselectSupervisorRunner、isSupervisorRoutingSelection（src/control-server/request/supervisor/supervisor-routing.ts:13,300,340）。旧はClaim前にrequester、Claim後に有効なClaimのassigneeを選び、project、期限、identity、bindingを検査する（同:220,300）。RustのRequest会話通常経路はprojectとownerのBindingを優先順で1件選び、Runner状態と接続sessionを読む（crates/awop-control-plane/src/conversation_target.rs:11）。これはClaim後選択の対応を証明しない。残比較: Claim後の通常入口・期限切れ・identity不一致・各拒否結果をRust側で特定し照合すること。
- 既存比較資料・試験記録の確認: docs/migrations/rust/2026-11-30-parity/source-behavior-index.tsv:473-476,481は5ファイルを部分照合と分類。source-symbol-uses.tsv:2829はselectSupervisorRunnerの旧本体・試験参照を区別する。legacy-suite-results.tsv:18,33,221,234には旧DB結合4件・3件、旧unit 22件・9件の成功記録があるが、Rustとの同一入力比較の証明ではない。今回テスト・DBは実行していない。

## Findings

- 報告（未検証）: 観測: RustのRequest会話には選択、永続投入、結果拒否の対応経路がある。ただし旧Supervisorの独立APIと同一の契約・状態遷移であるとは、確認した原典と既存資料から判定できない。
- 報告（未検証）: 未解決: 5ファイルすべてに個別比較が残るため、完全な機能別照合としては部分完了。特にClaim後ルーティングのRust通常入口と、旧Supervisor固有の再送・結果保存の同一入力証拠が必要。

## Follow-up

- なし
