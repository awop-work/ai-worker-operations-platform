# R2-W08 再レビューと増分解析の再検証

- Worker: Coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: runner、spec
- Updated At: 2026-12-19T03:05:56Z

## 実行結果

[Runner #88](https://github.com/awop-work/awop-runner/pull/88#pullrequestreview-6421037563) の `6291bb9e5a43` では、標準ライブラリの呼び出しが一つ残るだけで、別の依存先を変更しても更新案が返らなかった。[マップの増分更新](../../../../requirements/08-maps.md#135-増分更新)と[AC-12](../../../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新)に照らして修正が必要と判断した。[未解決参照の修正](../../../17-phase-2/tickets/AWOP-17-16-C8.md)を `741756cc9e19` に反映した。

[資料 #296](https://github.com/awop-work/ai-worker-operations-platform/pull/296#pullrequestreview-6421037900) の指摘を受けて、[差分と周辺の再解析](../../../17-phase-2/tickets/AWOP-17-16-C1.md)と[参照先の照合](../../../17-phase-2/tickets/AWOP-17-16-C7.md)をいったん完了数から外した。元の条件と追加の検証を終えてから両方を戻し、修正1件（3人日）を加えた。[R2-W08](../../../EXECUTION_ORDER.md#r2-w08)は17件完了。第2フェーズは206件中162件完了で、見積もりの合計は653人日。

## 変更Path

- Runner の `crates/awop-runner/src/analysis/` と `analyzers/typescript/`。変更前後の参照をRunner内で照合し、確定した依存と未解決の参照を分けて返す。呼び出し件数に読み込みを含めない。
- 資料の `implementation-tasks/17-phase-2/tickets/`、`PHASE_2.md`、`EXECUTION_ORDER.md` と検証記録。

## 検証

- [初回の修正](../../tickets/17-phase-2/AWOP-17-16-C8/20261219T025333Z-slot-1-attempt-01.md)でRustとTypeScriptの指摘を再現して修正した。追加でPythonの `math.sqrt` を残すと失敗し、取り除くと同じ変更が通ったため差し戻した。
- [再修正](../../tickets/17-phase-2/AWOP-17-16-C8/20261219T030458Z-slot-1-attempt-02.md)で対象のRust試験62件が合格。実際のTypeScript解析器を使い、通常解析との整合、内部依存の欠落・曖昧さ、改名、分割、版の競合、読み取り上限と取消しを確認した。`cargo fmt`、`cargo check --locked --offline -p awop-runner --all-targets`、`npm run typecheck`、`git diff --check` に合格。コンパイル時の警告は残っている。
- 同じRust差分を隔離環境にコピーし、`cargo test --locked --offline -p awop-runner --lib review_incremental_` で追加の4件が合格。ローカルGitでRust、Pythonの標準ライブラリの有無、両言語の同時変更を比較した。旧依存を外して新しい依存を残し、混在時は未解決の呼び出し2件と読み込み1件を区別した。内部の参照先が失われた場合は未解決の件数が変わらなくても更新を見送った。
- 資料PRの45ファイルで相対リンク1,334件と、全206件の状態、依存順、工数を照合した。awop-ops の `check:traceability`、`check:decision-mapping`、`check:open-decisions` は失敗したが、資料の修正前（`f649c3d929cd`）と出力・終了コードがそれぞれ一致した。

## Findings

[Workflow #11](https://github.com/awop-work/awop-workflow/pull/11#pullrequestreview-6421037443)（`e44f2a44b71f`）の複数リポジトリの完了判定、[Control Plane #208](https://github.com/awop-work/awop-control-plane/pull/208#pullrequestreview-6421037669)（`aa46f0a7f8ed`）の再指示の処理順、[Web #74](https://github.com/awop-work/awop-web/pull/74#pullrequestreview-6421037796)（`42ab7ff8d9f8`）の初回表示時の既読位置は、前回の修正で指摘が解消した。同じ版のCI成功を確認し、追加変更は行っていない。

## Follow-up

新しい未解決参照や、引数・書式の変更などで同じ参照と確認できない場合は更新を見送る。通常起動からの認証付きマップ取得、サーバーへの保存と履歴表示は[後続の結合確認](../../../17-phase-2/tickets/AWOP-17-16-C4.md)に残る。今回の確認は更新案までで、実環境への反映は行っていない。
