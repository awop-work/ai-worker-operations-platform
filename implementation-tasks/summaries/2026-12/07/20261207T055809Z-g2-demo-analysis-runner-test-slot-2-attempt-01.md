# g2-demo-analysis-runner-test 実行Summary

- Task: g2-demo-analysis-runner-test
- Worker: slot-2
- Attempt: 348037ee-55f1-4c94-9679-32336c0bec79
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T05:58:09.856Z

## 実行結果

実動作済み probe を基に、Claim、通常 Handler、実 Git・Node 解析器、製品 Wire encoder をつなぐ明示実行テストを追加した。既存差分は保持した。Cargo コンパイルが既存の Protocol と Runner の不整合で失敗したため、受入条件の達成は確認できていない。

## 変更Path

- crates/awop-runner/src/runtime/initial_analysis.rs
- crates/awop-runner/src/runtime/initial_analysis_demo_test.rs

## 検証

- git diff --check: 成功。
- cargo test --locked --offline -p awop-runner --lib --no-run: 失敗。既存の transport/finalizer.rs が参照する Protocol の finalizer recovery 関数3件を解決できず、コンパイルが終了コード101で停止した。

## Findings

- 報告（未検証）: 固定 Demo の Tree SHA、Draft の18件、scope との一致、.env の除外を検査するが、許可済み18項目の独立した一覧を確認できておらず、一覧との完全一致は未検証。
- 報告（未検証）: 固定・合成の実フィクスチャによる明示実行は行っていない。合成ソースの remote が probe の固定値と一致するかも未確認。
- 報告（未検証）: Cargo の依存エラーにより、追加したテスト自体のコンパイル成功も確認できていない。

## Follow-up

- 固定 Demo の許可済み18パスの正本と、合成フィクスチャの repository binding 条件を提示してください。
- 既存の Protocol と Runner の finalizer recovery 契約の不整合を解消後、指定 Cargo コマンドと固定・合成両フィクスチャでの明示実行を確認してください。
