# Runnerの所属・保存・再試行の判定整理

- Worker: coordinator
- Outcome: scoped implementation and local checks completed; formal acceptance pending
- Execution Repository: runner、protocol
- Updated At: 2026-11-17T16:51:07Z

## 変更

- Credential authorityの登録情報と取得したClaimのSession・Generation・Runner照合を、それぞれの所属確認として整理した。
- JournalとCheckpointの保存用ポート、HTTPの再試行対象、通知と実行結果の検査を整理した。プロパティを再読する順序、短絡、既存エラーと例外境界は維持した。
- 独立レビューで初期候補の配列・コールバックによる判定は不要と指摘されたため、最終候補では直接の短絡判定に修正した。

## 検証

- 既存Unit Test 6ファイルは187件成功、skipなし。Runner本体とテストの型検査、`git diff --check` が成功した。
- 変更前後の162ケースで、HTTP状態、ファイル操作メソッド、実行結果、Credential bindingの判定・エラー・getter読取順が一致した。
- 反映先と検証済みコピーの入力が一致した。結合SHA-256はRunner `1f01e706b42c21dc2961b4da8e4fe6d8df28fc42bc9c5803328da276f39f7700`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。

## 留保

- 上記は対象範囲の検証であり、変更後の全Integration、Native、Release Gateや正式受入の成功を示さない。
