# parity-old-conversation-result-kinds 実行Summary

- Task: parity-old-conversation-result-kinds
- Worker: slot-1
- Attempt: ddc2dbb6-1235-4088-a678-4b61cc373982
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:59:32.832Z

## 実行結果

固定 commit 81a55d666c0e65ed38a42e63d2a3379bce7da1df の TS と Rust を静的に比較した。Rust は複数の結果を APPLIED receipt として保存するが、REQUEST_IMPACT_ANALYSIS の結果は従来の分析結果取得経路に到達できない。Protocol の型・検証規則は指定された read scope 外のため、旧 production が受理する全 operation の網羅性と、各 payload の到達可能性は確定できない。

## 変更Path

- なし

## 検証

- git show / git grep 81a55d6（指定された control-plane read scope）: 固定 commit のソースを読み取り専用で調査。テストは実行していない。

## Findings

- 報告（未検証）: 共通入口: TS production は result.operation が REQUEST_IMPACT_ANALYSIS の場合だけ専用 handler、それ以外は requestPlanControl に渡す（src/control-server/request/request-production-composition.ts:810）。TS は command と delivery の対応を検証し、予約・適用・receipt 保存を行う（src/control-server/runner-transport/request-conversation-transport.ts:589）。Rust も command 対応、認証、重複、認可、現在の Runner と intake snapshot を検査した後、単一 transaction で APPLIED receipt を保存する（crates/awop-control-plane/src/runner_conversation_delivery.rs:191、:231、:276、:325、:349）。以下の到達結果は、これらの前提検査を通過した場合のもの。
- 報告（未検証）: REQUEST_MESSAGE / REQUEST_ANSWER: TS は SUCCEEDED の requestIntakeDecision を適用し、CONTINUE は質問解決、CLARIFYING は質問作成と状態遷移、CONTRACT_DRAFT は仕様保存へ進む。結果は会話履歴に投影される（src/control-server/request/request-plan-control.ts:2393、src/control-server/request/request-intake-result-ingress.ts:255、:303、:332、src/control-server/request/request-conversation-history.ts:44）。Rust supported_reply は command.operation がこの２種で、SUCCEEDED なら payload.operation も同２種、decision があれば CONTINUE / CLARIFYING / CONTRACT_DRAFT に限定する。非 SUCCEEDED はこの追加条件を通さない（crates/awop-control-plane/src/runner_conversation_delivery.rs:114）。対応 decision を適用し receipt と履歴を生成する（同:342、crates/awop-control-plane/src/runner_conversation_decisions.rs:85、:133、:140、crates/awop-control-plane/src/request_conversation_read.rs:249）。この predicate だけから、他の decision 名が旧 Protocol 上で有効だとは断定できない。
- 報告（未検証）: TASK_CONTRACT_APPROVAL: TS の SUCCEEDED かつ proposal 付き結果は承認済み契約等を確認し、初期 Plan を作成して receipt とともに適用する（src/control-server/request/request-plan-control.ts:2550、:2643）。Rust は decision=APPROVE、proposal.proposalKind=TASK_PLAN の場合に検証し、Plan graph と enqueue を処理する（crates/awop-control-plane/src/request_initial_plan_proof.rs:11、crates/awop-control-plane/src/runner_conversation_delivery.rs:329）。proposal がない同 payload は records_receipt が true となり receipt のみ保存する（同:139）。proposal があるが Rust の initial-plan predicate に該当せず、他の受理条件にも該当しない場合は Unavailable で保存されない。旧 Protocol がそのような proposal を受理するかは未確認。
- 報告（未検証）: INITIAL_TASK_PLAN / PLAN_REVISION_RESULT: TS は payload がこのいずれかなら既存 Plan の所有関係と revision を確認して receipt を保存し、REPLAY を返す（src/control-server/request/request-plan-control.ts:2649）。Rust saved_plan_result も両 payload 名を検出し、既存 Plan、契約と承認を確認して receipt を保存する（crates/awop-control-plane/src/runner_conversation_delivery.rs:132、:153、:302）。Rust はさらに承認済み契約の存在を要求するため、TS が読める全既存 Plan に対する同等性はこの調査だけでは確定しない。
- 報告（未検証）: PLAN_REVISION_REQUEST / TASK_RESULT / SPECIFICATION_INTENT_QUESTION / SPECIFICATION_INTENT_ANSWER: TS の特別分岐に該当しない結果は汎用 saveResult に進む（src/control-server/request/request-plan-control.ts:2649）。Rust records_receipt はこれらを result.payload.operation として判定し、true なら receipt を保存するが、その predicate 自体は Plan 改訂や Task の状態変更を行わない（crates/awop-control-plane/src/runner_conversation_delivery.rs:139、:349）。これは command.operation の判定ではない。各名前が実際に有効な result payload として到達可能かは、scope 外の Protocol 規則を確認できず未確定。
- 報告（未検証）: SPECIFICATION_INTENT_QUESTION / SPECIFICATION_INTENT_ANSWER command に対する SPECIFICATION_INTENT_REVIEW payload: TS は review を保存し conflict resolution を実行して receipt を保存する（src/control-server/request/request-plan-control.ts:2453、:2525）。Rust は SUCCEEDED または DUPLICATE かつ decision が INTENT_UNKNOWN / SPECIFICATION_CHANGE / INDEPENDENT_CONFLICT の review を受理し、review 保存、仕様変更または独立 conflict の処理、必要時の CLI 質問発行を行って receipt を保存する（crates/awop-control-plane/src/request_specification_intent_question.rs:17、:38、:82、:97、:109、crates/awop-control-plane/src/runner_conversation_delivery.rs:339）。
- 報告（未検証）: SAFE_STOPPED: TS は一般 handler で receipt を保存する（src/control-server/request/request-plan-control.ts:2546）。Rust records_receipt の fallback は status=SAFE_STOPPED を受理するが、TASK_CONTRACT_APPROVAL など明示された payload.operation の match arm が先に評価される点に注意が必要（crates/awop-control-plane/src/runner_conversation_delivery.rs:139）。Rust の履歴表示対象は result.operation が REQUEST_MESSAGE / REQUEST_ANSWER の場合に限られる（crates/awop-control-plane/src/request_conversation_read.rs:168、:269）。有効な SAFE_STOPPED の payload 形状は Protocol 未確認。
- 報告（未検証）: REQUEST_IMPACT_ANALYSIS: TS は結果の impactAnalysis を現在の repositoryMaps に照らして検証し receipt を適用する。その後 analyze の同じ operation key で保存結果を読み、COMPLETED と投影済み影響を返す（src/control-server/request/request-impact-analysis.ts:42、:62、:93、:114）。Rust delivery は command.operation で特別受理し、context version 3・最新 command 等を確認して結果全体を receipt に保存するが、ここでは TS の repository impact 検証や projection を行わない（crates/awop-control-plane/src/runner_conversation_delivery.rs:263、:305、:349）。Rust の公開 impact-analysis 経路は GET のみで、contract_versions.impact_analysis を読むため、単に delivery された receipt の impactAnalysis はこの経路から到達できない（crates/awop-control-plane/src/browser_requests.rs:60、crates/awop-control-plane/src/request_impact_read.rs:134、:190）。これは receipt 自体の消失ではなく、分析結果取得経路の欠落。
- 報告（未検証）: 提案: REQUEST_IMPACT_ANALYSIS の旧 analyze と Rust の公開経路・receipt の接続を仕様に照らして確認し、必要なら結果の map 検証と取得経路を復元する。その他の predicate の拒否や receipt-only 動作を欠陥と判定する前に、固定 Protocol の command/result 対応表と production 発行経路を確認する。

## Follow-up

- 全 operation の網羅性を確定するには、固定 commit が使用する @awop/protocol の conversation command/result 型と検証規則を read scope に追加する必要がある。
