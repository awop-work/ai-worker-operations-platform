# control-explore-error-boundary-review-20261109 実行Summary

- Task: control-explore-error-boundary-review-20261109
- Worker: slot-2
- Attempt: e222cca9-be2f-4613-9ed4-6ce5ac9ecd43
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T11:00:18.012Z

## 実行結果

読み取り専用で主要なエラー境界と本番経路を確認した。装飾された Error と識別ガードを撤去しながら、現在の呼び出し契約と診断を完全に維持するには、呼び出し側を含む契約変更が必要であり、単純な置換は推奨できない。全コード・フィールドの個別追跡は完了していない。

## 変更Path

- なし

## 検証

- ソース、指定要件、正式 Ticket、対象テストの読み取り: 主要な生成・変換・本番消費・トランザクション経路を確認。テスト、DB、ネットワークは指定に従い未実行。

## Findings

- 報告（未検証）: 確認事実: src/shared/error-family.ts は WeakSet で発行元を識別する。Command と Result は code、field、name、message を持つ Error を発行し、外側の catch は発行済みのものだけを再送出し、他の例外を INPUT_INVALID に変換する。Result 内の Command 検証失敗は詳細を COMMAND_INVALID / command に変換する。参照: src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:123、:933、src/control-server/workflow/explore-worker-result/explore-worker-result-contract.ts:141、:975、:1089。
- 報告（未検証）: 確認事実: Acceptance は code、任意の field、causeCode を持つ。入力時には Result の発行済みエラーだけを RESULT_INVALID / result の causeCode にし、独自の入力エラーは維持する。トランザクション内では Task State と Task Plan 等のエラーをそれぞれ STATE_TRANSITION_FAILED、IMPLEMENTATION_TASK_FAILED に写し、元の field と code を保持する。未知の失敗は最終的に PERSISTENCE_ERROR に分類される。参照: src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-contract.ts:139、explore-result-acceptance-input.ts:857、explore-result-acceptance.ts:1048、:1630。
- 報告（未検証）: 確認事実: 本番の Stage 検証は発行済み Command を再構成し、埋め込み Command の差し替えを拒否してから Result を検証する。後続処理は保存済み Result と Command の紐付けを検査し、同一トランザクションで Acceptance を呼ぶ。Transport は Result と Acceptance のコードを許可リスト化し、continuation の cause の code を診断に使う。Command コードは同リストにはない。field と Acceptance の causeCode はこの Transport 診断には直接含まれない。参照: src/control-server/workflow/task-workflow-production.ts:88、:230、src/control-server/workflow/task-workflow-production-continuation.ts:48、:521、:559、src/control-server/runner-transport/task-transport.ts:264、:320、:2820。
- 報告（未検証）: 確認事実: Acceptance は入力をトランザクション開始前に検証し、永続化済みの issuance・receipt・Result、現在の Task／Execution と Contract を照合する。Evidence 保存、必要な別 Implementation Task の作成、REVIEW と DONE 遷移はトランザクション内で行う。本番では Serializable トランザクション内で認可を再確認し、同じ Result の再送と異なる Result の拒否も扱う。参照: src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:293、:1080、:1302、:1430、:1630、src/control-server/workflow/task-workflow-production.ts:230、src/control-server/runner-transport/task-transport.ts:2820。
- 報告（未検証）: 提案: 信頼できる内部処理では、コード・フィールド・原因コードを持つ明示的な成功／失敗の値を順に返し、外部入力や依存先が投げた例外は個々の呼び出し箇所で既存の分類に変換する。書き込み後の失敗はトランザクションを確実に abort させ、終了後に診断へ変換する必要がある。文字列 code、name、instanceof による発行元判定は偽装可能なので代替にしない。検証順、foreign throw の扱い、ネストした診断と replay 判定は変更しない。
- 報告（未検証）: 阻害する契約上の証拠: 現在の公開関数は失敗時に code、field、name、message を持つ Error を throw し、テストもそれを観測する。装飾 Error の全面禁止とその挙動の完全維持は両立しないため、値を返す方式への移行をそのまま「挙動不変」とは判断できない。特に tests/unit/awop-04-04-d0-explore-execution-result.test.ts:412 は foreign throw と発行済み例外について正確な名前、コード、フィールド、メッセージを検証する。互換性の対象を明確にしないまま既存の throw 契約を削除することは推奨しない。
- 報告（未検証）: 要件根拠: requirements/04-workflow.md:122 と implementation-tasks/04-workflow/tickets/AWOP-04-04-D1-explore-accept-next-action.md は、読み取り専用、Evidence と調査限界、現在の Execution、Supervisor の次処理、別 Implementation Task を要求する。Git 統合は Explore DONE 条件に含まれない。
- 報告（未検証）: 後続の検証候補: tests/unit/awop-04-04-d0-explore-execution-result.test.ts の Claim・scope・read-only・foreign throw・hostile Proxy、tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts の検証順・stale・receipt／issuance・安全なテキスト・書き込み前拒否を維持する。tests/integration/awop-04-04-d0/explore-execution-result.test.ts と tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts で実行経路を確認し、後者の専用 DB ケースでは永続化、後段失敗時の rollback、stale、unsafe text を skip なしで検証する。追加で本番 Transport の診断と同一／異なる Result の再送に対する回帰確認が必要。今回いずれも実行していない。

## Follow-up

- 既存の throw される Error の name・code・field・causeCode・message とエラー識別関数を互換性の対象とするか、または呼び出し側を含めた戻り値契約の変更を認めるかを確定する。
- 残る各エラーコードとフィールドの発生箇所、優先順、全消費箇所を個別に照合し、本番 Transport と replay の既存テストを特定してから実装範囲を確定する。
