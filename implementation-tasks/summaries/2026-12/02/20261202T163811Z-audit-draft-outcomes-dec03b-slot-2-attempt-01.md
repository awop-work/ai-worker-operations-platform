# audit-draft-outcomes-dec03b 実行Summary

- Task: audit-draft-outcomes-dec03b
- Worker: slot-2
- Attempt: 71352fa3-d2f7-4732-af3a-3a1795e45622
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:38:11.744Z

## 実行結果

固定HEADの旧TypeScriptストアとRustの草案受理・会話表示経路を机上比較した。旧エラーコードは画面にそのまま返されず、経路によって拒否分類、通知、または内部例外になる。指定された実測資料はspecの固定HEADに存在せず、既存HTTP実測との完全な対応は判定できなかった。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree（指定された読取範囲）: 読み取りのみ。control-plane HEADは3dc0c73554354d78095da29ef63d72f339b6bad8、spec HEADは5745daea6056a689a71450e2ec438f8c9a3c7500。追加試験は実施していない。指定のspec資料 docs/migrations/rust/2026-11-30-parity はこの固定HEADのtreeに存在しない。

## Findings

- 報告（未検証）: 前提：以下の旧コード名はすべて CONTRACT_DRAFT_REPOSITORY_ を冠する ContractDraftRepositoryErrorCode の値。利用元と対応は条件単位の比較であり、Rustに同名エラー型があるという意味ではない。定義は src/control-server/persistence/contract-draft/contract-draft-contract.ts:16、発生箇所は src/control-server/persistence/contract-draft/contract-draft-repository.ts:259。
- 報告（未検証）: INPUT_INVALID：旧ストアの入力・proposal・result検証で発生。Supervisor result ingressでは準備時例外をINVALIDに変換し、呼出側はRESULT_INVALIDとして拒否する。Rustでは草案の形式・内容検証失敗の一部がSPECIFICATION_INVALID通知になるが、delivery自体の不正は400 RUNNER_CONVERSATION_CONTRACT_INVALID等になるため、一対一対応ではない。根拠：旧 repository.ts:460,511,1094、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:316、crates/awop-control-plane/src/runner_conversation_contract_draft.rs:48、runner_conversation_delivery.rs:43。
- 報告（未検証）: PROJECT_SCOPE_VIOLATION：旧ProjectContextやproposalのproject不一致、Request所有者不一致で発生し、Supervisor ingressの事前拒否SCOPEはAUTHORIZATION_DENIEDになる。Rustでは認証・所有Requestの照合や対象Repositoryの検証に分かれ、対象Repository不適合はSPECIFICATION_INVALID、Requestが見つからない場合はFailure::Staleとなる。全条件の等価性は追加試験が必要。根拠：旧 repository.ts:452,470,961、旧 supervisor result ingress.ts:328、Rust runner_conversation_decisions.rs:48、runner_conversation_contract_draft.rs:64。
- 報告（未検証）: REQUEST_NOT_FOUND：旧saveの事前拒否はINVALID、readCurrent等の内部読取では例外。Rustの所有Request不在はFailure::Stale、Runner向け409 REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE。これは画面の草案不存在表示を実測したものではない。根拠：旧 repository.ts:827,961,1094、Rust runner_conversation_decisions.rs:52、runner_conversation_claim.rs:64。
- 報告（未検証）: NOT_FOUND：旧submitForApproval／returnToClarifyingの対象草案不在で内部例外。旧readは不存在をnullで返す。Rustの既存CONTRACT_DRAFTの一致する草案がない場合はSPECIFICATION_INVALID通知。対象選択・競合条件が異なるため同等性は未確定。根拠：旧 repository.ts:1048,1111,1180、Rust runner_conversation_contract_draft.rs:230。
- 報告（未検証）: STATE_CONFLICT：旧saveのRequest状態不適格は事前拒否STALE、submit／returnの状態不適格は内部例外。Rustはsnapshotと現Requestの状態不一致をFailure::Staleとし、草案に移れない状態はSPECIFICATION_INVALID通知とする。根拠：旧 repository.ts:982,1185,1203、旧 supervisor result ingress.ts:332、Rust runner_conversation_decisions.rs:59、runner_conversation_contract_draft.rs:82。
- 報告（未検証）: REQUEST_VERSION_CONFLICT：旧save事前拒否はSTALE、lifecycleの期待Request version不一致は内部例外。Rustはsnapshot version不一致や条件付きUPDATE不成立をFailure::Stale、Runner向け409 SESSION_STALEとする。草案保存中の競合を実HTTPで再現した証拠は未確認。根拠：旧 repository.ts:893,983、Rust runner_conversation_decisions.rs:59、runner_conversation_contract_draft.rs:107、runner_conversation_claim.rs:64。
- 報告（未検証）: VERSION_CONFLICT：旧submit／returnでexpectedDraftVersion不一致、またはreturnの条件付き更新不成立時の内部例外。Rust草案の適用は同じexpectedDraftVersion APIを使わず、既存内容・digest照合とRequest version更新で保護する。旧条件そのものの公開応答や等価性は判定できない。根拠：旧 repository.ts:1051,1234、Rust runner_conversation_contract_draft.rs:107,230。
- 報告（未検証）: DUPLICATE：旧saveではoperationまたはdraft IDの衝突をINVALIDに分類し、DB一意制約違反も内部DUPLICATE例外に変換する。Rustの草案INSERTでoperation衝突は保存失敗としてSPECIFICATION_INVALID通知。一方、deliveryの同一operation再送は別の冪等経路でACCEPTED／DUPLICATE／409となるため、同じ条件として扱えない。根拠：旧 repository.ts:875,970,994、Rust runner_conversation_contract_draft.rs:249、runner_conversation_delivery.rs:349。
- 報告（未検証）: RESULT_STALE：旧ストアでは既存operationの草案が返却済みまたはRequestが現行状態でない場合、事前拒否STALEとしてSupervisor側RESULT_STALEになる。Rustには同名草案エラーはなく、現Requestとsnapshotの不一致などはFailure::Staleで409 SESSION_STALE。返却済み草案の同一operation再送が完全に同じ結果になるかは未確認。根拠：旧 repository.ts:975、旧 supervisor result ingress.ts:332、Rust runner_conversation_decisions.rs:59、runner_conversation_claim.rs:64。
- 報告（未検証）: STORE_UNAVAILABLE：旧ストアのDB等の失敗を内部例外に変換し、Supervisor result ingressは例外をRESULT_INVALIDとして扱う。RustのDB失敗は通常Failure::UnavailableでRunner向け503 REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE、特定の競合SQLSTATEは再試行後409となる。旧会話処理での例外伝播と画面の最終応答は条件別の追加試験が必要。根拠：旧 repository.ts:870、旧 supervisor result ingress.ts:338、Rust runner_conversation_claim.rs:35,73。
- 報告（未検証）: INVARIANT_VIOLATION：旧保存行の不正な型・値・project等を検出する内部例外。Supervisor result ingressのcatchに達すればRESULT_INVALIDとなる。Rustには同名の草案ストア例外はなく、保存草案の内容・digest不一致はSPECIFICATION_INVALID、会話結果のdigest等の不整合は画面読取でREQUEST_UNAVAILABLEとなる。破損条件ごとの対応は未確定。根拠：旧 repository.ts:656,698、旧 supervisor result ingress.ts:338、Rust runner_conversation_contract_draft.rs:230、request_conversation_read.rs:273。
- 報告（未検証）: 画面に表示されるRust経路：草案内容不正などの通知は、草案変更をsavepointで巻き戻しつつ受信結果をAPPLIEDで保存し、RunnerにはHTTP 200 ACCEPTEDを返す。後の会話読取はSPECIFICATION_INVALIDを「仕様の保存は保留中です。作成された仕様が検証を通過できませんでした。内容を確認して、追加のメッセージを送ってください。」に置き換える。未解決質問は別のUNANSWERED_QUESTIONS文言。Runner向けの409／503自体を画面表示と同一視できない。根拠：crates/awop-control-plane/src/runner_conversation_decisions.rs:21、runner_conversation_delivery.rs:342、request_conversation_read.rs:291。
- 報告（未検証）: 既存HTTP試験コードが示す条件：crates/awop-control-plane/tests/browser_auth_http.rs:2440はRunner差替え時のdelivery／resultsの409 SESSION_STALE、復帰後の200 ACCEPTED、同一結果再送の200 DUPLICATE、同一operationで本文変更時の409 OPERATION_CONFLICTをアサートする。これは草案エラー11種の発生試験ではない。同ファイル:2340は保存済み通常会話結果のGET表示と、digest破損時503 REQUEST_UNAVAILABLEを検証するが、草案のSPECIFICATION_INVALID通知は検証していない。
- 報告（未検証）: 旧TypeScriptの統合試験 tests/integration/request-intake-conversation.test.ts:1100 はContext v3でimpactAnalysisのない草案をdeliveryし、ACCEPTED、草案・Version未作成、SPECIFICATION_INVALID保存をアサートする。HTTP実測の記録ではなく、Rust実装の実行結果でもない。requirements/03-request-contract.md:11,92は必要情報の確定と草案の状態遷移を定めるが、11内部コードのHTTP対応は規定していない。

## Follow-up

- 指定の docs/migrations/rust/2026-11-30-parity を含む固定commitまたは資料を提示してほしい。既存HTTP実測の条件と結果を照合できる。
- 必要なら、未回答質問、v3 impactAnalysis欠落、草案不一致、各version競合、scope拒否、DB障害をそれぞれRunner deliveryから会話GETまで実DBで検証し、HTTP応答と画面文言を確認する。
