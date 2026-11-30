# cp-local-conversation-parity-remaining 実行Summary

- Task: cp-local-conversation-parity-remaining
- Worker: slot-1
- Attempt: 83f66b93-dd1e-4a25-a7bd-d54108f539b4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T16:42:04.943Z

## 実行結果

旧版とRustの公開入口を読み取り比較し、deliveryに受入差の候補を1件特定した。旧版の本番結果適用までの到達を確認できていないため、確定した受入差とは判定していない。ファイル変更、DB接続、テスト実行は行っていない。

## 変更Path

- なし

## 検証

- 基準commit 26d945574c212d03804845a25b5774eaf7e9a23f のrunner transport・persistenceとRust対象3ファイルの読み取り比較: 実施。公開HTTP経由の動作とDB mutationは未実行。

## Findings

- 報告（未検証）: 観察された差の候補: RustのPOST /api/runner/v1/conversation/deliveryおよび/resultsの結果保存では、未適用結果に対する認可SQLがrunner_bindings.status='ACTIVE'を要求する（crates/awop-control-plane/src/runner_conversation_delivery.rs:264）。旧版のrequest-conversation-transport.tsでは、command投入時の対象bindingとしてACTIVEとALLOWEDを許容し（基準commitの同ファイル:469）、delivery自体は保存済みcommandとRunner sessionの一致を検査した後、result handlerに渡す（同:589）。ただし旧版の本番result handlerがALLOWEDを最終的に受け入れるかは未確認。
- 報告（未検証）: 最小比較fixture案: 専用テストDBに同一requesterが所有するProject、非withdrawnのRequest、ACTIVE membership、REQUEST_CREATE有効権限、認証可能で接続中のRunner/sessionと現行restore generation、status=ALLOWEDの対象Runner binding、同じbindingに紐づく整合したREQUEST_MESSAGE commandとdigestを用意する。未保存の整合した結果を両版のdelivery公開入口に送る。Rust側のコード上の期待は409 REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE、結果行の追加なし。旧版の期待結果は本番result handlerの確認または実行比較が必要であり、現時点では未確定。
- 報告（未検証）: CLI approvalと結果読取については、基準commitのrequest-cli-conversation.tsとRustのrunner_conversation_context.rsの入口・認可・分岐を静的に比較したが、公開入口からの確定した受入差は特定できなかった。仕様requirements/09-interface-and-artifacts.mdは今回の境界の個別挙動を判定する十分な根拠を示していない。

## Follow-up

- 旧版の結果適用経路と公開HTTPルートを確認できる読み取り範囲、および両版を比較する専用テストDB環境が必要。ALLOWED bindingで旧版が結果を適用するか確認してから、候補を受入差として確定する。
