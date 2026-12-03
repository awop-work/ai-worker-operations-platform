# review-request-plan-error-consumers-dec02 実行Summary

- Task: review-request-plan-error-consumers-dec02
- Worker: slot-2
- Attempt: ef85145b-921d-4909-8285-f5967f22b7b2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:22:11.528Z

## 実行結果

旧26d9455と配布81a55d6の通常の計画改訂経路で、Request所有者のRunner Bindingが存在しない場合のHTTP結果の差を原典から確認した。10コードの対応を列挙したが、計画作成・再承認の全条件についてRust側の到達経路とHTTP結果の照合は完了していない。既存比較資料の実証範囲とソースからの推論を区別している。

## 変更Path

- なし

## 検証

- REQUEST_PLAN_CONTROL_INPUT_INVALID: 旧では入力検証から送出され、HTTP 400 REQUEST_REQUEST_INVALID。Rustの改訂はRevision::parseでInvalidを返し同じHTTP結果。既存TSVでversion・revisionとも未指定、長すぎる／不正なキーを比較済み。decimal/exponentの既知差はTSV記載済み。旧 src/control-server/request/request-plan-control.ts:2056、src/app/api/projects/[projectId]/requests/route-implementation.ts:151、Rust crates/awop-control-plane/src/request_plan_revision.rs:24、browser_requests.rs:97。
- REQUEST_PLAN_CONTROL_AUTHORIZATION_DENIED: 旧では計画改訂権限不足や割当済みTaskを含む全体改訂の拒否で送出され、HTTP 403 REQUEST_ACCESS_DENIED。Rustも改訂権限不足・割当済みでDeniedを返す。既存TSVでassigned-ownerと別Taskの割当を双方403と実証済み。他の認可失効条件は未確認。旧 request-plan-control.ts:2081、Rust request_plan_revision.rs:97。
- REQUEST_PLAN_CONTROL_PROJECT_SCOPE_VIOLATION: 旧では不正なProject contextや取得したPlanのproject/request不一致で送出され、HTTP 409 REQUEST_CONFLICT。Rustに同名内部コードはなく、通常の対応条件のHTTP結果は未確認。外部入力が先に認可・404境界に遮られる条件と永続データ不整合の条件を区別して比較が必要。旧 request-plan-control.ts:180、1992、route-implementation.ts:169。
- REQUEST_PLAN_CONTROL_RUNNER_WAITING: 旧ではコードが定義・認識されるが、指定した旧のrequest・API範囲に送出箇所は見当たらない。仮にHTTP変換器へ渡されれば既定の503 REQUEST_UNAVAILABLE。通常のRunner待機はエラーではなくWAITING結果としてHTTP 200。Rustも改訂でWAITINGを返す。既存TSVでOFFLINE、PAUSED、復帰後の送信を双方比較済み。旧 request-plan-errors.ts:7、request-plan-control.ts:1196、Rust request_plan_revision.rs:188。
- REQUEST_PLAN_CONTROL_RUNNER_UNAVAILABLE: 旧ProductionのRunner Binding欠如で送出され、HTTP 503 REQUEST_RUNNER_UNAVAILABLE。Rustの改訂では同条件がDeniedとなり403 REQUEST_ACCESS_DENIED。両固定版のソースから差を確認したが、既存TSVにはこの条件の実測行がない。request-production-composition.ts:188、224、request-plan-control.ts:1148、Rust conversation_target.rs:17、request_plan_revision.rs:167、browser_requests.rs:97。
- REQUEST_PLAN_CONTROL_STALE: 旧ではPlan version／revisionの不一致等で送出され、HTTP 409 REQUEST_CONFLICT。RustはPlanConflictを返す。既存TSVでstale-version、stale-revision、片方のみstale、stale replayを双方409と実証済み。承認済みContractやrestore generationの他のstale条件は未確認。旧 request-plan-control.ts:2095、Rust request_plan_revision.rs:103。
- REQUEST_PLAN_CONTROL_DUPLICATE: 旧では会話メッセージや承認の同一キーに異なる内容が対応する場合などに送出され、HTTP 409 REQUEST_CONFLICT。改訂dispatchの異なる内容の同一キーはこのコードではなくREJECTEDを経て503 REQUEST_UNAVAILABLEとなり、RustもUnavailableであることを既存TSVで双方実証済み。承認・会話のDUPLICATE相当条件のRust HTTPは未確認。旧 request-plan-control.ts:1455、1739、1159、plan/route-implementation.ts:213、Rust request_plan_revision.rs:170。
- REQUEST_PLAN_CONTROL_CONFLICT: 旧では初期Plan作成時、既存Planまたは依存グラフと提案が一致しない場合に送出され、HTTP 409 REQUEST_CONFLICT。ただし旧コードはworkflowSourceの有無で経路が異なり、通常の製品経路で当該内部名に到達する条件とRustの同一条件のHTTP結果は未確認。既存改訂TSVのidempotency conflictは別経路の503であり、このコードの実証ではない。旧 request-plan-control.ts:1857、route-implementation.ts:169。
- REQUEST_PLAN_CONTROL_REAPPROVAL_REQUIRED: 旧ではコードが定義・認識されるが、指定した旧のrequest・API範囲に送出箇所は見当たらない。仮にHTTP変換器へ渡されれば既定の503 REQUEST_UNAVAILABLE。通常の再承認状態遷移をこの内部エラーの到達と同一視できない。Rustの同名エラーは確認しておらず、通常の再承認条件のHTTP比較も未確認。旧 request-plan-errors.ts:17、route-implementation.ts:151、route-serialization.ts:861。
- REQUEST_PLAN_CONTROL_UNAVAILABLE: 旧では必要な依存先の欠落や不正な内部状態などから送出され、既定でHTTP 503 REQUEST_UNAVAILABLE。RustにはUnavailableから同じHTTP結果への変換があり、改訂の同一キー・異なる内容も双方503と既存TSVで実証済み。ただし旧の各内部障害条件とRustの対応は未確認。旧 request-plan-control.ts:1943、plan/route-implementation.ts:213、Rust browser_requests.rs:97、request_plan_revision.rs:178。

## Findings

- 報告（未検証）: 通常の計画改訂で、承認済みRequestとPlanが有効で権限・version条件を満たすが、そのRequest所有者に対象ProjectのRunner Bindingが一件もない場合、旧26d9455は503 REQUEST_RUNNER_UNAVAILABLE、配布81a55d6は403 REQUEST_ACCESS_DENIEDを返す。旧はrequestPlanRevisionからdispatchConversationがRunner targetを読み、Production readerがBinding欠如でRUNNER_UNAVAILABLEを送出する（src/control-server/request/request-plan-control.ts:2138、1148、src/control-server/request/request-production-composition.ts:188、224、src/app/api/projects/[projectId]/requests/route-implementation.ts:165）。Rustはconversation_target::readがNoneを返し、改訂のsubmitがNoneをDeniedに変換する（crates/awop-control-plane/src/conversation_target.rs:17、28、crates/awop-control-plane/src/request_plan_revision.rs:147、167、crates/awop-control-plane/src/browser_requests.rs:97）。これは固定版の原典に基づく差であり、既存TSVによる実測はない。

## Follow-up

- 追加比較を行う場合、RUNNER_UNAVAILABLEのBinding欠如を対象にHTTP実測を行う。
- PROJECT_SCOPE_VIOLATION、DUPLICATE、CONFLICT、UNAVAILABLEのうち、通常の計画作成・再承認で到達する具体的条件を特定し、対応するRust経路とHTTP結果を照合する。RUNNER_WAITINGとREAPPROVAL_REQUIREDは内部名の実測対象ではなく、必要に応じて通常の待機・再承認状態を別途比較する。
