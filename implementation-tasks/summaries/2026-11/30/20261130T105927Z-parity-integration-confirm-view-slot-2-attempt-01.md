# parity-integration-confirm-view 実行Summary

- Task: parity-integration-confirm-view
- Worker: slot-2
- Attempt: b9bd3a2a-6717-4910-a159-76a514c9c740
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:59:27.065Z

## 実行結果

固定コミット 81a55d666c0e65ed38a42e63d2a3379bce7da1df を静的に追跡した。通常の再読込では、TS は保存済み confirmation を CONFIRMED として再構築しない。成功直後の POST 応答、専用 GET、Dashboard を区別する必要がある。

## 変更Path

- なし

## 検証

- git rev-parse 81a55d6; git grep and git show at 81a55d6 within the declared read scope: 静的調査を実施。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測事実 — Dashboard の通常読取は src/control-server/persistence/project-dashboard-read-model-reader.ts:777-808 から integrationConfirmationMap を呼ぶ。同 mapping の 429-481 行は REVIEW または対象 WAITING のみを扱い、最新の VERIFIED_IMPACT と対応する INTEGRATION Evidence を探す。評価には candidate を渡すが selectedCandidateId と confirmation 用 evidence を渡さない。従ってオンライン時は evaluator が WAITING を返し（src/control-server/workflow/integration-confirmation-contract.ts:1117-1129）、実際の Task が REVIEW なら mapping は結果を捨てる。成功後 DONE でも mapping は結果を作らず、Dashboard の integrationConfirmation は null になる。
- 報告（未検証）: 観測事実 — 成功後も Task が REVIEW で、Dashboard が該当 Runner を OFFLINE と判定する場合は、TS は REVIEW／integrationConfirmed=false／doneConditionsRechecked=false／reconfirmationRequired=true を返し、保存済みの適合する INTEGRATION Evidence を view の evidence に載せる（src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:442-455,465-513、src/control-server/workflow/integration-confirmation-contract.ts:1084-1097）。これは確認成功の事実を再表示するものではない。Dashboard の Runner 判定は execution projection に依存し、専用 GET の Runner 判定と同一とは限らない。
- 報告（未検証）: 観測事実 — Rust Dashboard も対象 WAITING または OFFLINE 判定の REVIEW だけに view を作る（crates/awop-control-plane/src/browser_dashboard_integration.rs:63-89）。共通 integration_view の integrationConfirmed は常に false、初期 evidence は null だが、Dashboard は適合 Evidence で evidence を上書きする（crates/awop-control-plane/src/browser_integration_confirmation.rs:310-338、browser_dashboard_integration.rs:80-89）。したがって固定の false や初期 null だけを見て、成功後の通常 Dashboard が TS では true や null 以外を返すべきだとは判断できない。両実装とも適合 Evidence を表示できる。
- 報告（未検証）: 観測事実 — 成功直後の応答は再読込と異なる。TS confirm は選択 candidate と保存済み Evidence を評価し、CONFIRMED、integrationConfirmed=true、doneConditionsRechecked=true、selectedCandidate と Evidence を返す（src/control-server/workflow/integration-confirmation-web-operation.ts:590-624,654-662、integration-confirmation-contract.ts:1134-1164）。シリアライザは selectedCandidate から selectedCandidateId を補う（src/app/api/projects/dashboard-read/route-serialization-integration.ts:276-308）。Rust の成功応答も true と選択 candidate、Evidence を返し、永続化時に done_conditions.integrationConfirmed=true と REVIEW または DONE を保存する（crates/awop-control-plane/src/browser_integration_confirm.rs:287-315,479-493）。
- 報告（未検証）: 観測事実 — candidate identity は任意の固定値ではなく、適合する INTEGRATION Evidence の evidenceId である。TS Dashboard は evidence.evidenceId を candidateId に使い（src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:442-477）、専用 production state reader も各 row.evidenceId を使う（src/control-server/workflow/integration-confirmation-production-composition.ts:263-276,380-416）。Rust も同じ Evidence row の id を candidateId として構築する（crates/awop-control-plane/src/browser_dashboard_integration.rs:76-84、browser_integration_confirmation.rs:296-306）。Dashboard は最新の適合 Evidence 一件を選ぶ一方、専用 reader は適合する複数候補を扱うため、複数行がある場合に両表示の候補集合を同一視できない。
- 報告（未検証）: 観測事実 — 専用 GET は Dashboard と別経路である。TS operation.read は選択・Evidence を指定せず評価し、readResult の evidence を null にする（src/control-server/workflow/integration-confirmation-web-operation.ts:424-463,475-484,533-552）。成功後 REVIEW で Runner が利用可能なら WAITING 評価と実状態の不一致で state conflict、OFFLINE なら REVIEW／false／evidence=null、DONE なら state conflict となる。Rust 専用 GET も REVIEW で利用可能なら conflict、OFFLINE なら REVIEW／false／evidence=null、DONE は state conflict である（crates/awop-control-plane/src/browser_integration_confirmation.rs:135-175,310-338）。
- 報告（未検証）: 未解決事項 — タスク契約には比較対象となる要件・AC の具体的な文書箇所が指定されていないため、この報告は実装上の観測に限り、再読込時の false や null が製品要件違反かは判断していない。実 DB や HTTP の実行検証は行っていない。

## Follow-up

- なし
