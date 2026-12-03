# parity-remaining-analysis-claim 実行Summary

- Task: parity-remaining-analysis-claim
- Worker: slot-2
- Attempt: dff18d0e-6126-4972-974c-b5e8f0440e0b
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T13:10:45.543Z

## 実行結果

配布版の実際のRust受信経路まで確認した。通常のEMPTY応答と、全相関項目を持つCLAIMED応答の実装例はあるが、正常応答におけるschema差の有無は、指定された読み取り範囲内の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- git show / git grep at 84ab9b8 and f25d5bc: 指定範囲の固定版ソースと旧試験を読み取り確認。テストの実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: f25d5bcの実運用HTTP 200応答は crates/awop-runner/src/transport/production.rs:462 から initial_analysis::parse に渡される。同パーサーは ClaimResponse の検証後、EMPTYをNoneとし、CLAIMEDのpayloadを初期解析commandとして検証し、元のpayloadとdigest、operation IDを保持する（crates/awop-runner/src/transport/initial_analysis.rs:64）。
- 報告（未検証）: 観測: Rustはsession、runner、restore generation、payload digestに加え、envelopeのprojectIdとrunnerId、scopeのprojectIdとrepositoryId、recordの7項目をcommandと照合する（同ファイル:81）。旧受信側はtaskIdとexecutionIdを拒否し、operationKeyをTASK_EXECUTEに限定する一方、envelopeのprojectIdとrunnerIdは存在時に照合し、scope recordのbaseMapVersionId、baseMapRootVersion、baseSourceDigestは存在時に照合している（84ab9b8のsrc/initial-analysis/command.ts:70,138）。
- 報告（未検証）: 観測: 旧単体試験にはbase Map関連の3項目をscope recordに含めないfixtureがある（84ab9b8のtests/unit/initial-analysis/runner.test.ts:179）。旧結合試験にはenvelopeにrunnerIdを指定せず、baseMapVersionIdとbaseSourceDigestがnullのfixtureがある（84ab9b8のtests/integration/awop-09-19-c26-initial-analysis-git.test.ts:200）。これらは受理済みメッセージを直接渡す試験であり、正常なHTTP claim応答として製品が生成することの証明ではない。
- 報告（未検証）: 観測: RustのCLAIMED schema検証は外部ProtocolのClaimResponseに委ねられており、ローカルの受信コードだけではtaskId・executionId・operationKeyの許容条件を確定できない。明示的な後段照合だけを見ると旧コードとの差があるが、通常の業務応答として到達可能な差と断定できない。
- 報告（未検証）: 観測: 旧結合試験は送信DraftとResultにtaskId・executionIdがないことを確認する（tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:305）。Rustの送信側も初期解析Resultをcommandに照合し、claimのoperation IDでtaskIdなしのenvelopeを構築する（f25d5bcのcrates/awop-runner/src/transport/initial_analysis.rs:205,276）。RustのJournal内部に生成されるtask／execution IDは送信envelopeのIDとは別である（crates/awop-runner/src/analysis/transport.rs:85）。
- 報告（未検証）: 観測: Rustは保存済みResultをcommandに照合し、Draft送信後にResultを送る。通知済みRECEIVEDの再送はDUPLICATEに変換する（同ファイル:121）。旧試験も配信再試行で解析を再実行せず、同じResultを再送することを確認している（84ab9b8のtests/unit/initial-analysis/runner.test.ts:307）。
- 報告（未検証）: 製品条件: 初期解析は登録済みRepositoryごとにProject Adminが明示開始し、結果は確定までDraftとして扱う（requirements/08-maps.md:130,140）。この条件と旧fixtureだけでは、前述の省略形が正常なclaim HTTP応答で発生するかは決まらない。

## Follow-up

- 判定を完了するには、両固定版に対応するProtocolのClaimResponse／message schemaと、正常claim応答の生成元またはその固定版試験を読み取り対象に含め、taskId・executionId、operationKey、envelopeのrunnerId、scope recordの省略・nullの到達可能性を照合する必要がある。
