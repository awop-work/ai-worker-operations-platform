# review-r7-draft-ack-result-parity 実行Summary

- Task: review-r7-draft-ack-result-parity
- Worker: slot-1
- Attempt: cf5aa4d3-2332-4fa0-8bc4-3cf70d823068
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T07:07:06.970Z

## 実行結果

旧実装と現行Rustの永続結果は異なる。ただし、指定範囲の証拠だけでは、成功したDraft再送後に旧RESULT_UNCERTAINの維持が必須か、利用者向け状態が同等かを確定できない。実際のControl Planeでは保存済みDraftが再claimを除外するため、mock fixtureの成功を実配送の証拠にはできない。

## 変更Path

- なし

## 検証

- 指定範囲のソースおよび固定commit 84ab9b8の読み取り: 完了。テスト、実装、外部接続は実行していない。指定されたcontrol-planeのrunner_initial_analysis_result.rsは存在しなかった。

## Findings

- 報告（未検証）: 観測: 旧84ab9b8のsrc/initial-analysis/runner.ts:807-833、869-880、904-935では、生成済みDraftの初回送信が失敗すると、DraftとSAFE_STOPPED/RESULT_UNCERTAINをJournalに保存する。同一呼出し内でDraftを再送し、その成功後も保存済みの不確定結果を送り、結果のack後にNOTIFIEDとする。tests/unit/initial-analysis/runner.test.ts:919-932の「uncertain draft delivery reports a safe reason without repeating analysis」は、初回送信のみ失敗、SAFE_STOPPED、FAILED/RESULT_UNCERTAIN進捗、解析1回を確認する。
- 報告（未検証）: 観測: 現行crates/awop-runner/src/analysis/handler.rs:269-285とanalysis/transport.rs:95-116、137-154、190-215は、生成したDraftとRECEIVEDを送信前にJournalへ保存する。Draft送信失敗はDelivery errorとして返り、再実行時は保存済みDraftとRECEIVEDを送信し、結果ack後にNOTIFIEDとする。runtime/initial_analysis.rs:393-423、441-443、712-723、747-751のfixtureは初回Draft送信失敗、同一bytesの2回送信、RECEIVED、ack後NOTIFIEDをassertする。旧結果との差はJournalの永続データにも存在する。
- 報告（未検証）: 観測: Rust Control Planeのcrates/awop-control-plane/src/runner_initial_analysis_draft.rs:120-138、177-201ではDraft保存時にBindingをCLAIMEDにし、同じDraftの再送を受け入れる。同じCPのrunner_initial_analysis_messages.rs:176-195では、CLAIMED後のSAFE_STOPPEDは状態変更なしでackされる一方、RECEIVEDはdelegationがIN_FLIGHTならACCEPTEDに更新し、既にACCEPTEDなら変更しない。ACTIVEでDraftがないSAFE_STOPPEDは同ファイル:194-235でREVOKED/FAILEDとFAILED進捗に更新される。したがってDraft保存後とDraft生成前の失敗は分けて扱う必要がある。
- 報告（未検証）: 観測: TypeScript Control Planeのsrc/control-server/runner/initial-analysis-runner-transport.ts:578-587、629-660は、送信応答としてSAFE_STOPPEDをSAFE_STOP、その他をACCEPTEDに分類し、結果受信ではそれぞれinvalidateまたはcompleteDelegationを呼ぶ。Draft ingressのinitial-analysis-runner-draft-ingress.ts:270-305は同一Draftを重複として受け入れる。CLAIMEDに対するinvalidateの実際の永続更新とreadiness投影の実装は指定範囲外のため、その挙動は確定していない。
- 報告（未検証）: 観測: requirements/09-interface-and-artifacts.md:87、95-103は重複解析防止、保存済みDraftの確認待ち表示、明示失敗との区別、およびDraft保存とMap確定の区別を要求する。C26 Ticket:47-52は重複解析を起こさず完了結果を再送・照合することを要求する。これらの指定文書は、Draft再送成功後もRESULT_UNCERTAINを維持すること自体や、R7の許容されるエラー表現差を明示していない。
- 報告（未検証）: 観測: src/control-server/runner/initial-analysis-production-transport.ts:132-142はACTIVE、ACCEPTEDかつDraftなしのBindingだけをclaimする。初回DraftがControl Planeに保存された後にackだけ失われると、現行Runnerの次のclaimによる再送が起動するとは限らない。fixtureはmock claimを用いるため、この実経路を証明しない。Draftが未保存の失敗と、保存済みでackだけ失われた失敗をそれぞれ検証する必要がある。
- 報告（未検証）: 提案: R7の受入は、保存済みDraftが確認待ちとして表示・操作可能で、同一Bindingの重複解析を起こさず、未保存の場合は安全に再送または明示的な復旧状態へ収束すること、結果ack後のみ通知済みにすることを最低条件とする。旧コードへの機械的なRESULT_UNCERTAIN復元より先に、実claim経路と両CPの永続状態・readinessを確かめる。必要な変更は既存のR7配送・復旧条件内に限定する。
- 報告（未検証）: 別件: process停止の観測不能はruntime/initial_analysis.rs:302-304の既存の独立したケースであり、Draft ack喪失からprocess稼働中とは推論できない。今回の送信差のための新しいstop observerは根拠がない。

## Follow-up

- R7の正式な移行要件と、エラー表現差を許容する条件の正本を提示するか、その読み取り範囲を指定してください。
- 実際のTypeScript Binding invalidate／completeDelegation、readiness投影、およびRust側のclaim・readiness消費コードを調査範囲に追加してください。これにより、保存済みDraftと失敗進捗の優先関係および実配送での収束を判定できます。
