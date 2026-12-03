# audit-ordinary-result-sequence-entry-dec03 実行Summary

- Task: audit-ordinary-result-sequence-entry-dec03
- Worker: slot-1
- Attempt: 51043dad-bc57-4061-b8b8-d54dab887cac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:10:06.855Z

## 実行結果

通常RESULTについて、指定版の旧入口と配布Rust入口は、leaseや状態が有効な間は保存照合まで到達し得ます。その場合、旧保存層は別resultId・次のsequenceを既存キーと区別しますが、Rustは同じcommandIdの既存行により拒否します。通常Runnerの確認できた版では、そのような2通目を自動生成する経路は見当たりません。ただしRunnerの対応固定コミットと、1通目の直後の具体的な状態が指定されていないため、実際の配布条件での到達性は確定できません。

## 変更Path

- なし

## 検証

- git show 529b060:schemas/runner/transport.schema.json; git show 26d9455:src/control-server/runner-transport/task-transport.ts; git show 81a55d6:crates/awop-control-plane/src/runner_task_plain_result.rs: ProtocolのRESULTはenvelope.resultIdを必須とし、payloadは下流で検証する（schemas/runner/transport.schema.json:120-174）。旧・RustともresultIdは送信envelope由来。sequenceはpayload.resultがobjectなら内側を優先し、なければ外側、未指定なら0、非負の安全整数に正規化する（旧task-transport.ts:1914-1923, 2875-2878、Rust runner_task_plain_result.rs:18-44, 76-82）。sequence変更時はRESULT payloadDigestも再計算する必要がある。保存するcommandIdは受信RESULTからではなく、operationId等に結び付く発行済みcommandから得る（旧task-transport.ts:2368-2399, 2919-2930、Rust runner_task_plain_result.rs:101-118, 125-145）。
- git show 26d9455:src/control-server/runner-transport/task-transport.ts; git show 26d9455:src/control-server/persistence/command-outbox/command-result-repository.ts; git show 26d9455:src/control-server/persistence/command-outbox/command-outbox-delivery.ts: 旧通常入口は先にスコープを認可し、保存トランザクションでも再認可する（task-transport.ts:2093-2315, 2882-2884, 3479-3495）。通常RESULTは有効なHELD lease、ACTIVE未解放claim、許容されるtask/execution状態などを要する。leaseが解放・期限切れ、claim解放、terminal task、または通常入口で許されないWAITING状態等なら保存照合前に拒否される。1通目の保存自体はcommandをACKNOWLEDGEDにするが、既にACKNOWLEDGEDでも受け付ける（command-outbox-delivery.ts:320-335）。状態・version等の認可と適用性を通過できる場合、repositoryはresultIdと(commandId, sequence)を別々に検索し、どちらも未使用なら既定オプションで作成する（command-result-repository.ts:268-286, 288-318, 320-385）。
- git show 81a55d6:crates/awop-control-plane/src/runner_task_liveness.rs; git show 81a55d6:crates/awop-control-plane/src/runner_task_plain_result.rs: Rustは公開RESULTを解析・認証し、送信payload digestを照合して通常結果処理へ渡す（runner_task_liveness.rs:105-135, 157-217）。通常処理の既存行SELECTより前に、未期限のHELD lease、ACTIVE未解放claim、許容task/execution状態、最新execution、command状態・task/queue version等を検証する（runner_task_liveness.rs:376-425、runner_task_plain_result.rs:88-148）。これらが維持され、通常の非Workflow・非integration経路に到達した場合、既存行をresultIdまたはcommandIdで検索し、完全一致以外を拒否するため、別ID・次sequenceの2通目は拒否される（runner_task_plain_result.rs:151-166）。1通目を保存しただけで必ずleaseが閉じるとは、この経路からは言えない。
- 対象Runner作業ツリーの src/transport/task-transport-http.ts、src/transport/transport-session.ts、src/runtime/task-workflow-results.ts を読み取り: 確認したRunner HEAD 1699715aでは、通常claim loopはcommandごとに結果を1回構築・送信する（task-transport-http.ts:914-950）。resultIdはoperationIdのハッシュから決定され（task-workflow-results.ts:109-112、task-transport-http.ts:773-785）、通常のsafeResult projectionはresultSequenceを出力しない（同:646-673, 764-772）。従って確認した通常送信経路には別ID・増分sequenceの2通目を自動発行する実装は見当たらず、Control Plane側ではsequence 0になる。ただし、このRunner HEADが旧Control Plane 26d9455に対応する固定版とは確認できない。

## Findings

- なし

## Follow-up

- 実効差の到達性を確定するため、1通目の保存後に2通目を受け取る時点の、対象commandの状態・task/execution/claim・lease・versionを含む既存の正規検証ケース、またはそのケースを一意に指定する入力を提示してください。旧通常Runnerについて固定版で断定するには、対応Runnerコミットの指定も必要です。
