# control-explore-command-cleanup-review-20261109 実行Summary

- Task: control-explore-command-cleanup-review-20261109
- Worker: slot-1
- Attempt: 1704b684-8405-45a2-b10e-a942c4a4f2d1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T12:58:48.251Z

## 実行結果

静的調査の結果、Command 固有の Error family と createExploreWorkerCommand の直接 alias は削除可能です。検証条件と正規化結果を維持し、すべての外来例外を固定の組み込み Error に変換することが条件です。テストは実行していません。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts src/control-server/workflow/explore-worker-result/explore-worker-result-contract.ts: 両ファイルとも task contract に指定された SHA-256 と一致。
- rg による指定範囲の参照・呼び出し経路の静的調査: 実施済み。テスト、DB、ネットワーク、実装は実行していない。

## Findings

- 報告（未検証）: 要件上、Explore は独立した Claim／Execution と読み取り専用の実行契約を持ち、結果の Supervisor 受理を経て DONE にする。根拠: requirements/04-workflow.md:122、implementation-tasks/04-workflow/tickets/AWOP-04-04-D0-explore-execution-result.md:33。
- 報告（未検証）: 観察: src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:862 の validator は readOnly、Task、Claim、Execution、状態履歴、identity、scope を検査する。内部の fail は code と field を持つ family 発行 Error を投げ、外側 catch は family 発行物だけを再送出し、それ以外を固定の入力不正に変換する。isExploreWorkerCommand は全例外を false にし、digest 関数は同じ validator の正規化結果をハッシュする。同ファイル:940、:950、:952。
- 報告（未検証）: 観察: production の直接呼び出しは、task-workflow-production-input.ts:286 の発行時と task-workflow-production.ts:97 の Result 検証時の alias、explore-worker-result/explore-worker-result-contract.ts:982 と explore-result-acceptance/explore-result-acceptance-input.ts:271 の validator、explore-result-acceptance/explore-result-acceptance.ts:324 の digest 経由である。src 内に他の production 呼び出しは見つからなかった。
- 報告（未検証）: 観察: Claim 発行は claim-reservation/claim-reservation-transaction.ts:666 の transaction 内で Command を生成し、失敗は同ファイル:706 以降で Claim Reservation の固定エラーへ変換される。Result validator は Command の失敗を RESULT_COMMAND_INVALID に変換し、受理入力は TypeError("command") に変換する。durable provenance の digest 失敗は COMMAND_MISMATCH に変換される。根拠: explore-worker-result-contract.ts:982、explore-result-acceptance-input.ts:269、explore-result-acceptance.ts:324。
- 報告（未検証）: 観察: task-workflow-production.ts:97 の発行済み Command の検証失敗は transport の RESULT_WORKFLOW 境界で処理される。task-transport.ts:264 と :320 の診断許可リストには Command 固有コードがなく、既定の TASK_WORKFLOW_EXPLORE_FAILED または継続ステップの UNCLASSIFIED が使われる。Result 固有コードや acceptance 固有コードは許可リストに残す必要がある。調査した経路に Command 固有の code、field、message を永続診断として保存する箇所は見つからなかった。
- 報告（未検証）: 観察: task-workflow-production-continuation.ts:578 の再開処理は保存済み Result と発行済み Command を再検証し、失敗時は immutable Result を pending のまま残す。exact replay と provenance の比較は正規化された Command、digest、保存済み Result に依存するため、正規化内容・判定順序・digest を変更してはならない。
- 報告（未検証）: 提案: Command モジュールの Error family、code／field／message 表、factory と predicate を削除する。既存の fail 呼び出しを組み込み Error に置き換え、validator の外側 catch は例外の種類にかかわらず固定の一般的な入力不正 Error を投げる。これにより外来 Error や Proxy の throw を識別子・メッセージ付きで外へ漏らさず、旧 family の発行元判定を不要にできる。内部 Error の code、field、name、詳細 message は変更されるが、その変更は task contract で許可済みであり、調査した product 経路では使われていない。
- 報告（未検証）: 提案: createExploreWorkerCommand の alias を削除し、二つの production 呼び出しと関連テストを validateExploreWorkerCommand に直接変更する。isExploreWorkerCommand と digest 関数はそれぞれ真偽判定と正規化後 digest という独自の意味を持つため、単なる forwarding alias として削除しない。
- 報告（未検証）: 必要な検証: D0 unit で正常な正規化と digest、readOnly／書き込み項目、範囲逸脱、非 ACTIVE または released Claim、終了済み・非 current・誤 stage の Execution、identity／履歴不整合を確認する。Proxy、accessor、外部 parser が投げる Error・非 Error・偽装 code を含め、固定 Error への変換と機密文字列の非漏出を確認する。Result の COMMAND_INVALID 変換、D1 の provenance mismatch と受理、04-13 の発行・transport 診断・完全一致 replay／不一致 replay・pending 再開を確認する。
- 報告（未検証）: 最終統合検証: tests/integration/awop-04-04-d0/explore-execution-result.test.ts の read-only、無効 Claim／scope、stale Result を更新して実行し、production transaction・durable evidence・replay を扱う既存の該当統合テストも実行する。必須 DB 統合テストが環境不足で skip された場合は未検証として報告する。

## Follow-up

- 実装担当は D0 正式 Ticket が当時の実装パスを限定している点に留意すること。今回の alias 削除には、その Ticket の列挙外にある二つの現行 production 利用箇所の更新が必要である。
