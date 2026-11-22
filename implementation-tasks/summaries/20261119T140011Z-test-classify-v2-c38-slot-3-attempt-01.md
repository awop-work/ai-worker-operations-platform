# test-classify-v2-c38 実行Summary

- Task: test-classify-v2-c38
- Worker: slot-3
- Attempt: 6bbc6ad8-63ed-4099-8e7b-305441e65d46
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T14:00:11.689Z

## 実行結果

読み取り専用の静的調査を行い、対象11ファイルにテスト宣言行106件を確認した。ただし全宣言のA〜F/U分類、代替テストとの照合、指定された固定コミットとの一致確認を完了できていないため、分類表と分類別集計は未提出。リポジトリのファイルは変更していない。

## 変更Path

- なし

## 検証

- 対象11ファイルに対する宣言行の静的検索（test、it、t.test）: 106件。テスト実行はしていない。

## Findings

- 報告（未検証）: 宣言行のファイル別件数: tests/api-client.test.ts 9、tests/console-navigation/navigation.render.test.tsx 7、tests/console-navigation/sidebar.interaction.test.tsx 5、tests/conversation-markdown.test.ts 2、tests/current-user/api.test.ts 21、tests/current-user/interaction.integration.test.ts 34、tests/current-user/render.integration.test.ts 8、tests/display-version.test.ts 1、tests/help/navigation.test.ts 2、tests/human-gates/api.test.ts 11、tests/human-gates/logic.test.ts 6。合計106宣言行。ループ内の宣言は各1行として数えた。
- 報告（未検証）: 通常PRでは .github/workflows/ci.yml:4 と .github/workflows/ci.yml:59-71 が実行入口。package.json:16-17 の npm run check はルート直下のコンパイル済みテストを実行し、CIの別ステップは2階層以降のコンパイル済みテストを収集する。ただし個々のファイルのコンパイル対象とskip条件は未照合のため、全件が実行されると断定できない。
- 報告（未検証）: tests/current-user/api.test.ts:248 と tests/current-user/api.test.ts:360 はエラーの分類結果に加えて内部プロパティの読取順も固定している。過剰詳細の候補だが、同一宣言内の分類結果の検出力と代替テストを照合していないため、主分類は保留。
- 報告（未検証）: 件数の目安約106件と、現作業ツリーの静的検索結果106件に差はない。ただし指定のフルコミットIDと現作業ツリーの一致は未確認。

## Follow-up

- 固定コミットの内容を確認したうえで、106宣言それぞれについて製品コード・要件・実行入口・必要な代替テストを照合し、指定の7列の表とA〜F/U別集計を完成させる必要がある。
