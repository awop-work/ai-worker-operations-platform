# migration-source-verdict-041 実行Summary

- Task: migration-source-verdict-041
- Worker: slot-2
- Attempt: 6a808e4d-56f4-4f16-9be1-f472a4fb5074
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:57:13.576Z

## 実行結果

固定版26d9455と81a55d6のソースを比較した。15ファイルすべてについて対応候補と未確定の分岐を記載したが、全分岐と失敗時の副作用の照合は完了していないため、判定を保留した。ファイル変更、外部接続、テスト実行は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 26d9455 and 81a55d6: 固定版のソースと呼出経路を読み取り専用で調査。全分岐の照合は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/app/api/projects/dashboard-read/route-dependency-validation.ts:64 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:291 | 旧は認証・認可・一覧・dashboard/task読取ポートの実行時形状を検証する。Rustは具体的なstateとDBを使用するが、依存構築失敗時の等価性は未照合。state構築と起動失敗時の証拠が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/projects/dashboard-read/route-input.ts:115 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:291 | 旧はセッション検証、認証・認可、ID解析、production依存解決を担う。RustはID検証、認証、ProjectView認可を行う。project一覧、期限・restore generationと依存解決失敗の各分岐について呼出元を含む照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/projects/dashboard-read/route-response.ts:31 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:58 | Rustはinvalid、not found、unavailableをno-store付きJSONに変換する。旧のaccess deniedを含む全ステータス、ボディ、成功時ヘッダーとの一致は未照合。
- 報告（未検証）: 4 | 保留 | 旧:src/app/api/projects/dashboard-read/route-serialization-integration.ts:238 | 配布:crates/awop-control-plane/src/browser_dashboard_integration.rs:20 | 旧はpayloadまたはenvelopeからsnapshot、evidence、候補を検証・投影する。Rustは現行generationのconfirmed evidenceから投影し、dashboardのreadから呼ばれる。旧envelope、候補選択、各異常値の扱いとの比較が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/projects/dashboard-read/route-serialization-map-change-approval.ts:44 | 配布:crates/awop-control-plane/src/browser_dashboard_map_approval.rs:366 | 旧はproject/taskの一致、変更・理由・確認済みevidence・matchingを検証する。Rust側はdashboardのreadから投影されるが、旧データと不正matchingの全分岐の比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/app/api/projects/dashboard-read/route-serialization-primitives.ts:5 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:99 | 旧は安全な文字列、日時、ID、任意値やpayloadの検証を共有する。Rust側の個別検証と最終schema検証について、旧の不正値・欠落値ごとの失敗動作の対応を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/app/api/projects/dashboard-read/route-serialization-task-details.ts:19 | 配布:crates/awop-control-plane/src/browser_dashboard_maps.rs:155、crates/awop-control-plane/src/browser_dashboard_execution.rs:138、crates/awop-control-plane/src/browser_dashboard_details.rs:406 | 旧はmap version、initial analysis、validation、operation、cancel cleanupを投影する。Rustのdashboard readは関連モジュールを呼ぶが、各フィールドと旧データの欠落・不正時の挙動を個別に比較する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/app/api/projects/dashboard-read/route-serialization.ts:283 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:202 | 旧はtask、project一覧、dashboardを投影し、不正な任意投影、WAITING状態の不整合、重複task IDを拒否する。Rustはtask payloadを組み立てるが、一覧と異常データの拒否・非表示の全分岐を確認する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/app/api/runner/v1/tasks/decision/route-implementation.ts:48 | 配布:crates/awop-control-plane/src/runner_task_decision.rs:74 | 両者は入力解析、runner/session/generationとcredentialの認証、回答処理、400・401・503を扱う。Rustはtransactionと競合retryを使用する。回答の重複、stale状態および失敗時のDB副作用の全分岐の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/app/api/runner/v1/tasks/decision/route.ts:8 | 配布:crates/awop-control-plane/src/runner_session.rs:202 | 旧はproduction依存からanswer portを選択し、不在時503を返して実装を呼ぶ。Rustは同じPOST pathをhandleに接続し、http.rs:187からrouterに統合する。通常起動のstate供給条件と依存不在時の動作の照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/app/api/runner/v1/tasks/read/route-implementation.ts:46 | 配布:crates/awop-control-plane/src/runner_task_read.rs:91 | Rustは入力解析、接続runnerとcredentialを検証し、owner不一致を拒否してtask projectionを返す。旧の認証例外、読み取り失敗、結果形式の各分岐との照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/runner/v1/tasks/read/route.ts:8 | 配布:crates/awop-control-plane/src/runner_session.rs:203 | Rustは同じPOST pathをread handlerへ接続し、http.rs:187からrouterに統合する。旧のproduction依存解決とポート不在時の503について、起動条件と失敗挙動の比較が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/confirmation-code/confirmation-code-verification-port.ts:544 | 配布:crates/awop-control-plane/src/invite_accept.rs:108 | 旧はcaller所有transactionで検証しaudit失敗時にthrowして変更をrollbackする。Rustはロック、期限切れ、試行回数、消費、auditを同一transactionで扱い、拒否時もcommitする。invalid input、鍵不在、消費結果の検証とaudit失敗時の呼出元のrollbackをさらに照合する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/gate/human-gate-approver.ts:21 | 配布:crates/awop-control-plane/src/runner_workflow_scope_gate.rs:66、crates/awop-control-plane/src/browser_dashboard_map_approval.rs:166 | 旧は6種類の判断を担当者・依頼者・管理者に対応付け、候補から選択する。Rustにはscope gateの担当者設定とmap approvalの担当者照合があるが、6種類すべての選択、候補不在、競合する候補の処理と呼出元を確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/gate/human-gate-domain.ts:211 | 配布:crates/awop-control-plane/src/human_gate_decision.rs:21 | 旧はOPEN gateの生成とAPPROVE・REJECT・RETURN・ESCALATEの状態、履歴、担当者を更新する。Rustは入力検証と会員・担当者・versionの確認を行う。生成経路、RETURN後の禁止遷移、担当者未設定・解除、履歴と失敗時のtransaction全体を照合する必要がある。

## Follow-up

- 各保留項目の旧呼出元からRustのDB mutationまたは応答までを固定SHAで追跡し、具体的な失敗・旧データ分岐を照合する。
