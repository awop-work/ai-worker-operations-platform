# compare-supervisor-scope-dec02 実行Summary

- Task: compare-supervisor-scope-dec02
- Worker: slot-2
- Attempt: a86a5a13-6269-4ac0-b237-ef2abde01852
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:07:55.381Z

## 実行結果

指定8ソースの主な責務と保存済み実測を確認した。全exportについて旧・Rustの独立責務、入力、保存効果を一対一に照合するには至っていないため、製品全体の同等性は判定できない。新規の挙動差は確認していない。

## 変更Path

- なし

## 検証

- 保存済み比較記録と requirements/04-workflow.md:96、requirements/12-acceptance-scenarios.md:253 の読取: 要件はRequest整理・質問・Draft・初期計画をRequesterのRunnerで行い、Taskの担当指定・Claim後は対象AssigneeのRunnerへ切り替える。固定版のソース一覧は docs/migrations/rust/2026-11-30-parity/source-snapshot-inventory.tsv:475 に記録されている。Git操作やテスト再実行は行っていない。
- requester-runner-supervisor-admission.ts の照合: 旧 parsePreparedDispatch:360、authorizeSnapshot:516、normalizeAuthorizationDecision:595、reauthorizeCommand:652 は入力、認可状態、再認可を扱う。Rust conversation_target.rs:11 の read はProject・所有者・復元世代から対象を取得し、request_conversation_write.rs:297 と runner_conversation_delivery.rs:293 で使われる。保存済み旧DB試験 awop-03-02-requester-runner-supervisor-contract.test.ts は4成功・失敗0・skip 0。全認可入力と待機理由の対応は未照合。
- requester-runner-supervisor-contract.ts の照合: 旧 parseRequesterRunnerSupervisorCommand:856、parseRequesterRunnerSupervisorResult:890、createRequesterRunnerSupervisorCommand:971、createRequesterRunnerSupervisorResult:1048、hasMatchingRequesterRunnerSupervisorContext:1155 は命令・結果の契約と文脈を扱う。Rust runner_conversation_delivery.rs:43 の handle と同:114 の supported_reply は配送結果の入口にある。旧単体試験 awop-03-02-requester-runner-supervisor-contract.test.ts は22成功・失敗0・skip 0で、同:73 は定義済み選択肢を検証する。全フィールド、例外メタデータ、直接利用可能な契約APIの対応は未照合。
- requester-runner-supervisor-dispatch.ts の照合: 旧 createRequesterRunnerSupervisorDispatcher:205 は認可後の発行、待機、送信、同一操作の再送と保留中送信の再認可を行う。旧単体試験:278、:307、:419、:468 は保留中再送、再認可、選択されたRequester所有Runner、オフライン時WAITINGを扱い、スイートの保存済み結果は22成功。Rustの配送先確認は conversation_target.rs:11、claim経路は runner_conversation_claim.rs:260。送信失敗時のキャッシュと並行再送のRust側の観測は未照合。
- requester-runner-supervisor-result-ingress.ts の照合: 旧 validateRequesterRunnerSupervisorResult:82 と createRequesterRunnerSupervisorResultIngress:141 は結果の識別・世代・文脈確認、再認可、重複処理と提案保存を扱う。旧単体試験:473、:544、:609、:613 は重複、再認可、旧世代を扱い、保存済みスイート結果は22成功。Rust runner_conversation_delivery.rs:43 の handle、:191 の persist、:293 の対象再読取が製品経路にある。保存失敗が曖昧な場合の再送と全拒否コードの対応は未照合。
- requester-runner-supervisor.ts の照合: 旧 createRequesterRunnerSupervisor:112 は振り分け、発行、結果受理と任意のWorker提案処理を合成し、:184 は未設定時に予約利用不可を返す。保存済み standalone-capabilities.md:132 は旧独立振り分け180条件と選択結果18組の実測を記録し、同:134 はRust通常経路の conversation_target::read にClaim期限・担当者入力がないと記録する。通常の誤配送は観測されていない。closure.md:35 は任意注入した旧予約・復旧機能がRustにない一方、旧通常構成も注入しないと区別する。MockとProduction factoryを含む全公開面は未照合。
- supervisor-proposal-contract.ts の照合: 旧 parseSupervisorProposal:1091、isSupervisorProposal:1101、hasSupervisorProposalDiscriminator:1113 は提案の構文と識別を扱う。旧単体試験 awop-04-03-d0-supervisor-proposal-schema.test.ts:122 は全提案kind、:180 はclosed recordを検証し、保存済み結果は9成功・失敗0・skip 0。Rust request_initial_plan_graph.rs:97 の plan_input_from_proposal はTask Planを扱い、同:281、:304 の単体試験はID・scopeと不正graphを検査する。7種類すべての構文・拒否条件と独立parserの対応は未照合。
- supervisor-proposal-validation-core.ts の照合: 旧 isValidationSnapshot:232、reject:240、versionIdFor:499、validateTaskPlanGraph:1031、taskPlanServerReferenceIds:1123、validateParsedProposal:1406 はsnapshot、参照、graph、提案ごとの検証を提供する。Rust request_initial_plan_graph.rs:97 の plan_input_from_proposal と同:304 の不正graph・context試験に部分的な対応がある。旧 routing-validation DB試験の保存済み結果は3成功・失敗0・skip 0。全提案kindの参照先、版、scopeと拒否値をRust側と個別照合できていない。
- supervisor-proposal-validation.ts の照合: 旧 validateSupervisorProposalForServer:362 と validateSupervisorProposalForServerAsync:408 はサーバーsnapshot・参照読取を使った検証を提供する。旧 request-intake-result-ingress.test.ts:133、:171 はDraftのscope・Evidenceと現在のMapを扱い、保存済みスイート結果は9成功・失敗0・skip 0。Rust request_initial_plan_proof.rs:106 は保存前の計画proposalを検証する。同期・非同期readerの全分岐とDraft等の保存直前の参照変化は未照合。

## Findings

- なし

## Follow-up

- 残る各exportと提案kindについて、旧関数から通常呼出経路と保存境界を追い、Rust側の対応関数・行と保存済み実測値を個別に対応付ける必要がある。特に認可待機、送信失敗・並行再送、結果保存失敗、全提案の参照・版・scope検査が未完了。
