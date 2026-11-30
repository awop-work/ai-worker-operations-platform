# refactor-decision-consumer-review-20261116 実行Summary

- Task: refactor-decision-consumer-review-20261116
- Worker: slot-3
- Attempt: 3b5ae469-d539-4eed-b479-ca5ef1c08e86
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-16T12:42:48.379Z

## 実行結果

現行コードから、意味上の境界を分ける価値がある混在条件を4件確認した。いずれも現時点で動作不良を断定する指摘ではなく、判定の保守性を改善する提案である。指定範囲全体の網羅的な調査は完了していない。

## 変更Path

- なし

## 検証

- 静的なソース・要件確認: 実施。Runner、Web、Protocolの対象箇所と、Request承認・再送・古いExecutionに関する要件を照合した。
- テスト: 契約により実行していない。

## Findings

- 報告（未検証）: 【Runner】src/runtime/cli-task-coordinator.ts:815-822 — Journal entryの存在、通知種別、現在の待機通知との一致、回答operationの再送整合性を一つの拒否条件に混在させている。通知の適格性と回答の再送同一性を別々の名前付き判定にすると、再送規則の変更時に境界を確認しやすい。提案は同じエラーを返す順序付きガードへの分割。entryがnullの場合の短絡評価、後続のworkflow sourceとsessionの照合、accepted後のmarkAnsweredを維持する。検証は欠損・通知種別違い・待機ID違い・同一／異なるoperation IDと送信呼び出しの有無を確認する。要件根拠はai-worker-operations-platform/requirements/05-local-runner.md:141-143。
- 報告（未検証）: 【Runner】src/security/provider-permission.ts:273-282 — permission IDの入力妥当性と、2つのpolicy versionから導かれるversion keyの整合性を同じ拒否条件で判定している。前者は入力形状、後者はversion間の意味的整合性であり、分けるとversion形式変更時の影響を限定できる。まず必須値を検証し、その後でversion keyを照合する最小分割を提案する。いずれも現状どおりinvalidとしてfail closedし、undefined値の検査を照合より先に保つ。検証は各値の欠損、不一致、整合するsnapshot、および呼び出し側のdeny結果を確認する。
- 報告（未検証）: 【Web】src/app/request-contract-approval-logic.ts:422-434 — 最新Requestのidentity、Request version、承認待ち状態、Contractの存在とversion整合性を単一のbooleanに畳んでいる。操作対象の一致、状態、鮮度を名前付きの局所判定に分けると、承認直前の再取得で何を保証しているか追いやすい。src/app/request-contract-approval.tsx:847-867は不一致時にPOSTを止めて最新値を反映するため、この挙動と既存の一律STALE_CONTRACT_VERSION表示、短絡評価を維持する。検証は各軸を単独で変えた場合にPOSTしないことと、全一致時の送信を確認する。Server側の最終認可は引き続き必要。関連要件はrequirements/03-request-contract.md:60-62。
- 報告（未検証）: 【Protocol】runner-api/task-decision-answer.ts:304-326, 460-474 — answer bindingが通知・操作のidentity、task/session binding、restore generation、clientを一つの比較にまとめ、replay判定ではさらにdecision kindとchoiceを加えている。identity、generation、回答内容を意味ごとに分けて同じ順序で合成すれば、stale sessionと異なる内容の再送に対する安全条件を個別にレビューできる。提案は内部predicateの分割に限り、公開型・戻り値・エラーを変えないこと。通知照合はanswer同士の照合と比較項目が異なるため、両者を安易に統合しない。検証はoperation IDが異なる場合のnew、同一内容のreplay、各binding・generation・choiceの不一致拒否、および通知の選択肢検証を確認する。
- 報告（未検証）: 【対象外とした例】src/security/provider-permission.ts:207-213は各識別子の入力検証、runner-api/runner-protocol-contract.ts:82-92は単一識別子の形式検証であり、条件数だけを根拠に混在した業務判断とは扱わなかった。src/execution/runner-task-ingress.ts:147-154の存在確認は後続のidentity参照を守る単純なガードであり、それ自体を分割対象とはしなかった。

## Follow-up

- 残りのRunner、Web、Protocol production codeを調査し、同様の候補がないか確認する。今回のWeb確認は限定的で、WebのAGENTS.mdが指定するawop-web-ui skillは宣言されたread scope外のため読んでいない。
- 上記提案を変更する場合は、記載した境界ごとの検証と、Protocolの公開契約およびConsumer互換性を確認する。
