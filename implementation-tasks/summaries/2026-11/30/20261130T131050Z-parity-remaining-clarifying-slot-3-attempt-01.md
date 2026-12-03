# parity-remaining-clarifying 実行Summary

- Task: parity-remaining-clarifying
- Worker: slot-3
- Attempt: ac86fa72-a782-4f64-828a-7542f6a17aff
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:10:50.879Z

## 実行結果

固定版の読み取り範囲内で質問作成・回答保存の経路を照合した。旧版の公開ヘルパーと通常経路は区別できたが、両版が呼ぶプロトコルの実装と実際のフォームは読取範囲外のため、空・重複選択肢を通常経路で送った際の最終結果と、フォーム入力の全挙動は確定できない。

## 変更Path

- なし

## 検証

- git show / git grep at 26d9455 and 81a55d6 within the declared control-plane scope: 固定版のソースとテストを読み取り確認。テスト実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 【確認事実】旧版 26d9455 の公開 validateClarifyingQuestion は、テスト上 SELECT_ONE の空配列、重複選択肢、FREE_TEXT の空 instructions をエラーにする。正規の FREE_TEXT と非空 instructions は受理する（tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:340、:369）。これは公開ヘルパー単体の証拠であり、通常の Runner 結果経路の実行結果そのものではない。
- 報告（未検証）: 【確認事実】旧版の通常経路は Runner decision を parseRunnerRequestIntakeDecision に渡した後、CLARIFYING の各候補を questions.create に渡す（src/control-server/request/request-intake-result-ingress.ts:76、:303）。create は同じ公開 validateClarifyingQuestion を呼び、失敗時は保存前に Invalid Clarifying question repository input を送出し、成功時にトランザクション内で質問を保存する（src/control-server/persistence/clarifying-question-repository.ts:445、:498、:928）。正規 FREE_TEXT の作成と回答後の状態遷移は integration テストに記載されている（tests/integration/request-intake-conversation.test.ts:208）。
- 報告（未検証）: 【確認事実】Rust 81a55d6 は Runner 結果を外部プロトコルの parse_runner_conversation_result_delivery_for_command で検証し、その後 CLARIFYING の質問を直接 INSERT する（crates/awop-control-plane/src/runner_conversation_delivery.rs:231、crates/awop-control-plane/src/runner_conversation_decisions.rs:140）。INSERT 自体には選択肢の空・重複検査がない。保存済み質問の会話読取では、SELECT_ONE／SELECT_MANY の options が1〜256件で各値が非空かつ一意であることを検査し、不正なら unavailable となる。FREE_TEXT は非空の instructions を要求する（crates/awop-control-plane/src/request_conversation_read.rs:435、:442、:486）。この読取検査だけから、作成前の拒否を断定できない。
- 報告（未検証）: 【確認事実】空文字の回答本文は、旧版の会話 POST が body.trim().length === 0 で拒否し、Rust も body.is_empty() で拒否するため、どちらもそのままでは回答として保存しない（src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:61、:214；crates/awop-control-plane/src/request_conversation_write.rs:53）。Rust はさらに本文の前後空白などを拒否する一方、旧版のこの入口は非空白文字を含む前後空白をこの時点では拒否しない。後段の最終結果はここだけでは確定しない。
- 報告（未検証）: 【確認事実】有効な回答は質問IDと会話本文として扱われる。旧版は appendMessage から保存経路へ渡し、テストでは回答保存後に質問は OPEN のまま answeredAt が設定され、後の Runner 処理で解決される（src/control-server/request/request-plan-control.ts:1479；tests/integration/request-intake-conversation.test.ts:211）。Rust も OPEN 質問の answered_at 更新と conversation_messages への本文 INSERT を同一トランザクションで行い、後の decision 適用で RESOLVED にする（crates/awop-control-plane/src/request_conversation_write.rs:288、:399、:415；crates/awop-control-plane/src/runner_conversation_decisions.rs:105）。この Rust の保存箇所では本文を選択肢と照合していない。
- 報告（未検証）: 【未解決】旧版公開ヘルパーの空文字選択肢の個別テスト、Rust の Runner 入力パーサーが空・重複選択肢を保存前に拒否するか、フォームが空欄や自由記入をどの本文に変換するかは、許可された範囲内の証拠だけでは確定できない。上記の読取時エラーを作成時エラーと同一視することはできない。

## Follow-up

- 完全な照合には、両固定版で使用する @awop/protocol の該当実装と、対象フォームを所有する awop-web の固定版ソースを読取対象として指定する必要がある。
