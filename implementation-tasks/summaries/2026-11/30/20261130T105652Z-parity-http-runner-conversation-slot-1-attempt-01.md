# parity-http-runner-conversation 実行Summary

- Task: parity-http-runner-conversation
- Worker: slot-1
- Attempt: 5011c3df-e0a4-40ef-a280-30215b09ba51
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:56:52.362Z

## 実行結果

81a55d6 の7操作を静的に比較した。以下の差分はコード上で確認した範囲であり、全入力の同等性を保証するものではない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 81a55d6: 指定されたソース範囲を静的に確認。実行時プローブ、テスト、外部接続、ファイル変更は行っていない。作業ツリーの HEAD は対象 commit と異なるため、対象 commit の内容を直接参照した。

## Findings

- 報告（未検証）: readRunnerCliConversationContext: TS route → cli.context は会話履歴、質問、契約、承認済みプランを返し、Rust read → cli_context も同じ種類の情報を読む。差分として Rust は requests.status を5状態に限定するが、TS の readOwnedConversation は非 withdrawn の所有 Request を読み、同じ状態制限を設けていない。根拠: src/app/api/runner/v1/conversation/context/route.ts、src/control-server/runner-transport/request-cli-conversation.ts、src/control-server/request/request-api.ts:576、crates/awop-control-plane/src/runner_conversation_context.rs:242、crates/awop-control-plane/src/browser_requests.rs:260。
- 報告（未検証）: startRunnerCliConversation: TS route → cli.start → startRequest と Rust start → cli::start は Request と初回メッセージを作成し、送信または待機の receipt を返す。Rust は requests と audit を作成し、送信可能なら request_conversation_commands を保存、既存 command は REPLAY とする。比較の限界: 全ての待機理由や競合結果の同等性までは確認していない。根拠: src/app/api/runner/v1/conversation/start/route.ts、src/control-server/runner-transport/request-cli-conversation.ts:300、crates/awop-control-plane/src/runner_conversation_context.rs:300、crates/awop-control-plane/src/request_conversation_cli_write.rs:96。
- 報告（未検証）: decideRunnerCliConversationApproval: TS route → cli.approval は REJECT で決定を保存して receipt null、APPROVE で決定・dispatch・プランを返し、Rust approval → cli_approval::apply も両 decision を受け付ける。比較の限界: 各決定後の永続状態と replay の全分岐は確認していない。根拠: src/app/api/runner/v1/conversation/approval/route.ts、src/control-server/runner-transport/request-cli-conversation.ts:349、crates/awop-control-plane/src/runner_conversation_context.rs:341。
- 報告（未検証）: sendRunnerCliConversationMessage: TS route → cli.send/read と Rust send_or_read はメッセージ・回答の送信、または result=1 で PENDING/COMPLETED の結果読取を行う。Rust の通常送信は conversation message を追加し、送信可能なら command を保存する。Rust の read は context と同じ5状態に Request を限定する一方、TS の readOwnedConversation は非 withdrawn Request に同じ制限を設けない。根拠: src/app/api/runner/v1/conversation/send/route.ts、src/control-server/runner-transport/request-cli-conversation.ts:394、src/control-server/request/request-api.ts:576、crates/awop-control-plane/src/runner_conversation_context.rs:242、crates/awop-control-plane/src/request_conversation_cli_write.rs:145。
- 報告（未検証）: deliverRunnerConversation: TS route → transport.deliver は結果処理後に結果を保存し ACCEPTED または DUPLICATE を返す。Rust handle は対応 command を照合し、intake decision、初期プラン、intent review 等を適用して request_conversation_results を APPLIED にする。Rust の supported_reply と records_receipt 等に該当しない結果は 503 となるため、全 operation の受理同等性は未確認。根拠: src/app/api/runner/v1/conversation/delivery/route.ts、src/control-server/runner-transport/request-conversation-transport.ts、crates/awop-control-plane/src/runner_conversation_delivery.rs:43。
- 報告（未検証）: acceptRunnerConversationResult: TS results route は delivery の POST を再公開し、Rust も results と delivery に同じ handle を使う。したがって確認した結果保存、decision 適用、ACCEPTED/DUPLICATE と未対応結果の制限は deliverRunnerConversation と共通。根拠: src/app/api/runner/v1/conversation/results/route.ts、src/control-server/runner-transport/request-conversation-transport.ts、crates/awop-control-plane/src/runner_conversation_delivery.rs:20。
- 報告（未検証）: claimRunnerConversation: TS route → transport.claim → claimCommand と Rust handle → select_command は候補を選んで command を CLAIMED に更新し、message または EMPTY を返す。再接続時は回復可能な WEB の会話 command を引き継ぐ。差分として TS repository の claim lease は設定可能で既定60秒、Rust の同一 session の lease は60秒固定。根拠: src/app/api/runner/v1/conversation/claim/route.ts、src/control-server/runner-transport/request-conversation-transport.ts、src/control-server/persistence/request-conversation-operation-repository.ts:361、crates/awop-control-plane/src/runner_conversation_claim.rs:197。

## Follow-up

- なし
