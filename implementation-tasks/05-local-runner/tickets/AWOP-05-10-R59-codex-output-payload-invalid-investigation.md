# AWOP-05-10-R59: Codex応答取り込みのPAYLOAD_INVALIDを調査

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- Integration target：develop
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md §8、requirements/03-request-contract.md §5
- 依存：AWOP-05-10-R56-CHAT（DONE）、AWOP-05-10-R58（DONE）

## 目的

利用者の「テスト」は返信成功するが「あなたはRunnerで動いているcodexですか？」は受信後PAYLOAD_INVALIDで停止する。今回は原因調査の依頼。具体的な失敗判定と再現条件を特定し、修正が必要なら最小の修正案を返す。推測による製品変更やセキュリティ検査の緩和をしない。

## 確認済みEvidence

0.1.27、CODEX AVAILABLE、Runner AVAILABLE、Setup／Project／Repository Bindingあり。追加メッセージはCommandになりCLAIMED、Result SAFE_STOPPED／PAYLOAD_INVALIDがAPPLIED。ローカルjournalの該当ResultIdはcli-adapter-result- prefixで、会話Hostの前段拒否ではなくlocal-cli-adapter.safeResultFor由来。

同質問のCodexローカルsessionは2026-10-04T06:17:12.155Z開始、commentaryとfinal_answerが記録されている。最終回答本文を既存Protocol parseRunnerConversationResultForCommandへ渡すローカル検証は成功。回答本文の既存secret-assignment／Bearer／絶対path候補検査は一致なし。Reasoning event_msgを同じ候補規則で調べた範囲でも一致なし。これだけでCLI stdout全体の検査／Codex event parserの成功は証明しない。Raw stdoutは現在journalに保存されていない。

local-cli-adapter.executeは入力contextとserialize後の検査、process終了、stdout全体の秘密／path検査、codexOutputParser、validatePayloadの順で処理する。safeResultForはCONTEXT_LIMIT_EXCEEDED／SECRET_CANDIDATE／LOCAL_PATH_CANDIDATE／INVALID_OUTPUTを一つのPAYLOAD_INVALIDへまとめる。どのcodeが実際に生じたかを明確に区別する。UTF-8 chunk／NDJSON frame、commentary／final_answer event形状、context追加、実使用Package／compiled versionの一致などをEvidenceに基づき絞る。

## Write Scope・調査入力

- `dist/codex-output-investigation/`（Git対象外の調査staging、TypeScript helper／tsconfig、Fixture、sanitized Evidence）
- Group製品Source、通常Checkout、installed App／常駐Runner、設定・認証・登録・実ユーザーDataは変更しない。

通常の兄弟awop-runnerと、R58の統合staging `dist/uninstall-fix-release/staging/ordinary-source`、現在のinstalled 0.1.27 compiled moduleを必要範囲で読み取れる。受入済みR56-CHAT差分と通常のR58／Task watch差分を保持する。

既存ローカルCodex session記録を読む場合は、OS homeの`.codex/sessions/2026/10/04`でsession metadata cwdが`Library/Application Support/AWOP/Runner/state/conversation-workspace`のものだけを調査対象とする。無関係なCoordinator／他Projectの会話は読まない。Runner state registration／journalは関連Command照合だけ、CredentialやKeychainは読まない。本文・reasoning・raw log・絶対path・認証値をReport／外部Evidenceへ転載しない。必要な再現Fixtureは合成データにする。実CLIや実AIへの送信・追加メッセージ投稿・自動再送は禁止。

既存adapterをローカルCLI doubleで通す等、特定分岐の再現は許可する。手書きhelper／FixtureはTypeScriptで型検査へ含める。製品コードを変える必要がある場合は根拠と最小Scopeを返し、この調査Ticketで勝手に実装しない。

## 受け入れ条件

- [x] 該当質問の入力→CLI→取り込み→Resultの対応を確認し、判定した分岐／内部codeを根拠とともに特定する。特定できない場合は不足Evidenceを具体化し、仮説を事実と呼ばない
- [x] 正常な短文と失敗する応答形状を安全なFixtureで比較し、実adapterを通して再現する。Codexローカル回答記録と実stdout記録は区別する
- [x] 候補を絞った局所検証・型検査・diff checkを実行し、秘密／path拒否条件を維持した最小修正案または不要の根拠を返す
- [x] sanitized Evidenceの実体・checksumを引き渡し、通常Source・installed Runner・実ユーザーData・外部サービスに変更がないことを確認する

## READY確認

依存DONE、既存Group Branch／Base確認済み、R58 completed回収・受入済み。固定Worker IDLE、調査artifact Scopeは他の製品Sourceと非重複。今回新しい外部送信はなく、実AI再現が必要ならCoordinatorが対象と送信内容を示して別途許可を求める。

## attempt-01 review and diagnostic preparation

Partial report reviewed and collected. Verified and persisted checksum-listed artifacts under acceptance-artifacts/AWOP-05-10-R59/attempt-01. Synthetic fixtures reproduce the ambiguity, but do not establish the incident code. No product fix or security relaxation is justified. Continue within the existing dist investigation scope to prepare an isolated, typed, branch-only observation harness.

Copy the accepted current adapter into the investigation staging and add only a diagnostic observer in that copy. Record the caught internal enum/code and coarse process stage; at stdout candidate failure, distinguish secret-pattern versus path-pattern booleans without retaining matching substrings or raw bytes. Do not change installed App, ordinary checkout, Group product source, public Result contract, or scanning policy. Maintain an original hash and a clearly identified diagnostic-only delta. Instrumented copying and compiling may reuse required sibling modules under the same ignored staging. Helpers and synthetic process doubles must be TypeScript and typechecked.

Default execution must use local synthetic doubles. Prove actual observer values for all relevant branches; do not use fixture names alone as observed codes. Include the harmless short-final-answer control and a harmless identity-question final text with commentary/final events. Confirm diagnostic additions preserve public result/status and candidate rejection. Prepare a concrete opt-in command for Coordinator to run against installed Codex after separate OpenAI external-send permission. Do not execute a live CLI or send another AI prompt as Worker. Fixed diagnostic input should be only the user question “Are you Codex running in Runner?” (use the original Japanese question in the private harness), synthetic identities and no real repository/source/history context. Record the actual fixed user text in the private handoff for Coordinator review, but no credential, private context or response text. Confirm the expected service and data scope, timeout, bounded in-memory stdout, original safety checks, and enum-only output. Coordinator owns live reproduction and any required external permission.

Prepare the observer and local evidence now. Report preparation completion and explicitly leave incident-specific observation unverified; formal Ticket stays IN_PROGRESS. If concrete live execution cannot be prepared safely, return the exact missing prerequisite rather than a speculative product fix.

## attempt-02 Coordinator review

Partial report and diagnostic-only patch reviewed and collected. Hook captures actual internal code/stage and candidate booleans, preserves public mapping and rejection rules. Verified checksum-listed artifacts and persisted original handoff under acceptance-artifacts/AWOP-05-10-R59/attempt-02. The proposed live mode inherited repository cwd, which could expose local repository context to Codex. Coordinator adjusted only the ignored diagnostic harness to create and clean up a neutral empty temporary workspace, passed explicitly as cwd; ordinary/product/installed Source is unchanged. Diagnostic compilation passed. Live execution remains unperformed and awaits explicit OpenAI-send permission. No claim of incident-specific root cause or product fix.

## Coordinator authorized single live observation / final investigation handoff

The user explicitly authorized exactly one diagnostic OpenAI send. Coordinator executed the reviewed diagnostic copy once with the original Japanese question, synthetic identities, and an explicit empty neutral temporary cwd. No repository/source/history context was supplied. The process exited successfully. Enum-only observation: publicStatus SUCCEEDED, publicReasonCode null, observed null, payloadTextPresent true. No adapter rejection was caught. Response text/raw stdout was not saved in investigation artifacts. The external diagnostic consumed CLI/provider usage; it is a Coordinator-only exception to the Worker no-send restriction, not permission for further sends. Product Source, installed Runner, AWOP registration and user messages were not modified. Existing CLI login and provider's normal handling were used.

Persistent reviewed input and live result: acceptance-artifacts/AWOP-05-10-R59/live-observation/repro.ts and sanitized-evidence.json, with SHA256SUMS. The earlier synthetic results remain in coordinator-neutral-workspace. Coordinator-neutral cwd correction and compilation are already validated. This live success does not prove the historical incident fixed or establish its caught code. Do not run live again.

Continue the investigation as a final local-only evidence review. Read the safe live observation, current diagnostic harness, and previous incident evidence; refresh investigation documents/checksums to distinguish original attempt-02 artifacts from Coordinator-adjusted current inputs. Summarize confirmed facts, candidate branches demonstrated by controlled fixtures, what the successful isolated probe rules out and what it cannot rule out. Identify the exact missing historical observation and propose the smallest safe diagnostic improvement as a recommendation only (e.g. enum/stage classification without raw output); do not implement product changes or relax safety checks. Do not speculate that scanning all stdout is the proven historical cause. If exact root cause is unobservable, the AC permits explicit concrete missing-evidence documentation; completed investigation may state that limit, without claiming a fix or an exact code. Return a final report with persistent sanitized artifacts/checksums and scoped verification. No real CLI, external send, user-message replay, or changes outside the existing investigation staging scope.

Retry gates: dependencies remain DONE; worker-1 is IDLE, prior partial collected, investigation scope remains isolated and non-overlapping, Group Branch/Base unchanged.

## Coordinator final acceptance

Attempt-03 completed report inspected, then collected. Confirmed investigation-only scope and current product adapter hash matches the previously verified input. Reviewed actual diagnostic delta, synthetic output (2 successful controls and 5 rejected cases), and the separate one-time live observation; live JSON exactly matches the Coordinator's retained approved result. Worker recorded successful repository typecheck, diagnostic compilation, local-double execution and diff check. No further live send was performed. Verified all 12 checksum-listed artifacts and copied them with SHA256SUMS into persistent acceptance-artifacts/AWOP-05-10-R59/attempt-03. Artifacts remain retained for any future diagnostic consumer.

AC1 is satisfied by the explicitly permitted missing-evidence outcome: command/result correlation and adapter catch origin are established, but historical internal code/stage and captured process stdout are absent. No exact historical rejection branch or resolved incident is claimed. AC2 is satisfied by the actual observed synthetic branches, separate from saved Codex session records. AC3 is satisfied by scoped validation and the recommendation to record enum/stage/candidate booleans without raw text or weakening rejection; no speculative product fix. AC4 is satisfied by persistent sanitized artifacts/checksums and scope review; the Coordinator's separately authorized single OpenAI send is explicitly documented as the only external diagnostic exception.

Investigation is complete within these evidence limits. The response failure itself remains unresolved. Future observation in the actual Runner process requires a separately scoped diagnostic change/reproduction, not automatic replay of this question. No release, deployment, commit or PR was made by this Ticket.
