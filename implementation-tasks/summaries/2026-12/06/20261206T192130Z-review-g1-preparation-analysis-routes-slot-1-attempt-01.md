# review-g1-preparation-analysis-routes 実行Summary

- Task: review-g1-preparation-analysis-routes
- Worker: slot-1
- Attempt: 80ad71d2-756f-42c6-a210-123af292e575
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-06T19:21:30.483Z

## 実行結果

基準HEAD 7712161で、初期解析のclaim・progress・messageにあるAVAILABLE判定が、準備照合後もPAUSEDのRunnerを止めることを確認した。依頼会話のclaim自体には同判定はないが、呼び出し先のtarget選択は指定読取範囲外のため未確認。Workerの変更範囲と実HTTPテストの配置も提示されておらず、追加ファイルをWorker範囲外と確定できない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 基準チェックアウトが7712161c38fddcaf1b32975502d95f97881ef38fであることを確認。ビルド、DB、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_initial_analysis_claim.rs:196-231はserializable transaction内で現在のRunner Session・Restore Generation、Device資格を検証後、223行のrunner.availableでPAUSEDを503にする。candidateは同ファイル:137-163でOwnerに紐づくACTIVE・ACCEPTED・未期限切れのAnalysis Binding、ACTIVE Repository／Runner Binding、ALLOWED Repository Runner Binding、所属とTASK_EXECUTEを照合する。NewExecution laneも維持する必要がある。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_initial_analysis_progress.rs:89-118,127-177はserializable transactionで資格、Session、Generation、Owner、Project権限、個別Repository／Binding、現在のcommit・MapとGrantを照合し、Bindingをロックしてversion付き更新する。148行のavailable判定がPAUSED時の進捗を409にする。既存のreplay・phase単調性・失効・期限・draft作成済みの制約は維持すべきである。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_initial_analysis_messages.rs:123-141,151-235,242-302は資格とSession／Generationを検証し、ProjectとAnalysis Bindingをロックしてscope・digest・Owner・baseを照合するが、263行のavailable判定が結果とdraftの双方を拒否する。SAFE_STOPPEDはACTIVE BindingをREVOKED／FAILEDにし必要ならFAILED進捗を残す既存処理であり、開始後に準備証拠が変化した場合もこの安全結果を受け取れる設計が必要。通常結果やdraftの失効・scope検証はそのまま維持する。draft::persist内部は指定範囲外のため、その追加条件は未確認。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_conversation_claim.rs:122-138,208-218,261-315ではSession／GenerationとDevice資格を検証し、OwnerとGenerationに一致するcommandをロックして、conversation_target::readのRunner／Session一致後にCLAIMEDへ更新する。NewExecution laneは適用されるが、このファイル自体にはrunner.available判定がない。target選択側でPAUSEDが除外されるかは読取範囲外であり断定できない。
- 報告（未検証）: 提案: 準備証拠とProject／Repository／Repository Runner Binding／現在のSessionの一致は、個別初期解析を新規に渡すclaim時に、候補を特定した同一transaction内で確認する。依頼会話のclaimは候補Projectと現在Sessionを特定してから必要な証拠を照合する。手動停止、Cancel cleanup、配布drain、資格・権限失効は別途維持し、PAUSED全般を許可しない。証拠の保存形式と競合制御は指定ファイルに示されていないため実装を確定できない。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_task_receipt.rs:255-276,292-326,341-374では一般Taskの新規RECEIVEにrunner.availableとロック下のAVAILABLEを要求し、RESUMEには別の条件とcleanup検査がある。新しい準備証拠をこの一般Taskガードの解除に使わない。requirements/05-local-runner.md:56-62,90とAWOP-05-10-R35-runner-receipt-intent-api.md:21-31も手動停止、cleanup、受理済み結果と新規受領の区別を要求する。
- 報告（未検証）: 提案: 実HTTP回帰では、同一証拠のPAUSED Runnerによる依頼会話claimと初期解析claim→progress→結果／draft、異なるProject・Repository・Binding・Session証拠の拒否、手動停止とCancel cleanup中の新規受領拒否、資格・Grant・所属・権限・Session・Generationの失効拒否、開始後のSAFE_STOPPEDおよびprogress replay、配布drain中の新規claim拒否と安全結果の受理、一般Task RECEIVEが引き続き拒否されることを確認する。競合するPAUSE／claimとRestore／結果も実DBで確認する。

## Follow-up

- Workerの現在の変更ファイル一覧と準備証拠の保存・照合実装を提示し、上記3ファイルおよび必要な実HTTPテストファイルが範囲外か判定できるようにする。
- 依頼会話のtarget選択、初期解析draft保存、HTTPルーティングと既存実HTTPテストのファイルを読取範囲に追加する。これらを確認するまで、追加ファイルの完全な列挙とテスト配置は確定できない。
