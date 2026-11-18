# control-draft-validation-review-20261107 実行Summary

- Task: control-draft-validation-review-20261107
- Worker: slot-1
- Attempt: 5a307668-2598-4987-a036-7534a968c508
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-07T14:00:06.747Z

## 実行結果

現行のDraft parser、保存前の認可・整合性検証、Initial Analysis受信、Map適用と承認読取の失敗変換を確認した。変更後に維持すべき境界と具体的な検証不足を特定したが、提案タスクrevision 10の全文とBrowser側テストは提示された読取範囲で確認できず、比較は部分的である。

## 変更Path

- なし

## 検証

- 指定範囲のソース、要件、Ticket、テスト、TypeScript・decision-state・test-selection guidanceの読取: 実施。ソースのSHA-256はCoordinator Summaryと一致した。テスト、DB、Browser、ネットワーク、外部サービスは指示どおり実行・利用していない。

## Findings

- 報告（未検証）: 観察: src/control-server/analysis/change-set-draft-ingress-contract.ts:74 の固定メッセージは入力値や内部例外を出さない安全な失敗表現であり、種類ごとの文言を維持する必要がある。同Errorのname・code・fieldと発行同一性について、指定された製品ソース範囲で判定に使うのはingress自身の保存失敗変換のみで、外側の製品consumerによるcode・field読取は確認できなかった。テストのメタデータ期待値をそのまま要件とは扱わない。
- 報告（未検証）: 観察: src/control-server/analysis/change-set-draft-ingress.ts:165 と change-set-draft-ingress-policy.ts:226 では、入力正規化・digest確認、認可、current Map Version確認、Supervisor検証、保存の順に進む。保存時には正規のTask/Repository不整合とMap Version競合をそれぞれ安全な失敗に変換し、その他を保存不能にする。同じtry内のSupervisor不正も区別されるため、built-in Error化で任意のRepository例外や偽装codeを信頼したり、Supervisor不正を保存不能に誤分類したりしない設計が必要。プロジェクト不一致は認可・読取・保存より前に拒否される。
- 報告（未検証）: 観察: src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203 はparserの例外をINPUT_INVALIDに変換し、同:296のcreateより前に解析する。src/control-server/persistence/map-change-set-apply-repository.ts:465,1380 は保存済みDraftの解析失敗をSTATE_CONFLICTに変換し、Impact更新と新Map Version作成より前に解析・整合性確認する。map-change-approval-reader.ts:680 は安全な読取失敗へ変換する。requirements/08-maps.md:102,140,148 と AWOP-08-03-C1-R1-review-boundary.md はDraft保存、stale Version、Task/Repositoryおよび基準Commitの境界を裏付ける。
- 報告（未検証）: 提案・unit: tests/unit/awop-08-03-analyzer-server-validation.test.ts:20 の既存ケースを更新し、正規のVersion競合とTask/Repository不整合はそれぞれ既存の安全な文言、通常の例外およびそれらのcodeを偽装した例外は保存不能の文言になり、内部メッセージが漏れないことを確認する。同try内で生成されるSupervisor不正はSupervisor不正の文言を保つ。組込みErrorの形を確認しつつ、不要になる発行同一性やcode・fieldを固定しない。
- 報告（未検証）: 提案・fake integration: tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:450 は無効なresultIdを検査するが、不正なDraft payload自体のparser失敗を明示していない。正しいbinding情報とallowlist外のDraftを渡し、INPUT_INVALID、Draft create未呼出し、保存状態に変化なしを確認する。既存のscope拒否・retry・保存失敗ケースも維持する。
- 報告（未検証）: 提案・integration: Map適用の変更後検証では、不正な保存済みproposalを実際の適用入口へ渡しSTATE_CONFLICTとし、Impact phase、現行Map Version、Change Set状態、Auditが変化しないことを確認する。承認readerでは同proposalが安全な読取失敗へ変換されることを確認する。これらが既存ケースで既に同じ境界と副作用を十分に確認されている場合は重複追加しない。tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:1087,1208 には複数Impactとtransaction rollbackの既存実DB検証がある。
- 報告（未検証）: 観察: saveWorkflowImpactDraftInTransactionはSupervisor Impact生成を使い、対象のDraft payload parserを呼ばない（src/control-server/analysis/change-set-draft-ingress.ts:43）。したがって、parserの簡素化だけを理由に別のImpact workflowの2件目書込み失敗注入を追加する根拠はない。
- 報告（未検証）: 制約・未解決: 比較対象として指定されたrevision 10のタスク本文は提供されておらず、Coordinator Summaryと契約上の要約から意図を判断した。過去Ticketが挙げる tests/integration/awop-08-03-analyzer-draft-ingress.test.ts は現行パスに存在しない。Browser側リポジトリは読取範囲外であり、Browserテストの具体的な既存assertionや不足は判定できない。実DBとBrowserの確認は実装後の最終段階にまとめ、skipを成功として扱わない。
- 報告（未検証）: ソース版: parser SHA-256 8604032f7cdc498215fee854c378491cd980dcd2b0313deaa1b40f316a0b24de、ingress policy 6c8320fa7f569d9cd65be988b5a9079b57de274e9d07d698b89e8055bb271579、Initial Analysis受信 92aa774a6b42ba7e404dd9826f8372f26f2b3a0ad814f0bed7203de1dafa24af、保存済みDraft解析 d99cd3f3a8cc3fe2127d28464fa6023e9d2f41a8c0919432d7bff3d986516474、Map適用 d55e47f5a89850040e2bed41196c9062b78439231538886ea1a39e4c9fc8c753。

## Follow-up

- 提案タスクrevision 10の全文と、比較対象のBrowserテストの読取可能な資料を提示してほしい。
