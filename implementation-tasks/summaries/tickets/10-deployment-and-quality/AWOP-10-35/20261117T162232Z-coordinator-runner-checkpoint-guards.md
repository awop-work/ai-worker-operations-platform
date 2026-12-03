# Runner Checkpointの判定整理

- Worker: coordinator
- Outcome: scoped implementation and local checks completed; formal acceptance pending
- Execution Repository: runner、protocol
- Updated At: 2026-11-17T16:22:32Z

## 変更

- CheckpointのJournal選別、契約・実行識別、保存済みReceiptとWorktreeの照合を、それぞれの判断単位に整理した。対象外のJournalを飛ばす処理と、選択済み記録の不整合を拒否する処理は区別した。
- Git観測値の妥当性と記録済みWorktreeとの一致を別々に示した。比較順序、短絡、失敗時のエラー、非同期処理と副作用の順序は維持した。
- 独立レビューは初期候補のGit状態の単一用途クロージャを指摘した。最終候補ではそのクロージャを除いて2つの判断を明示した。レビュー報告の正式受入は保留中。

## 検証

- 最終候補に対する既存Unit Test 5ファイルは116件成功、skipなし。Runner本体とテストの型検査が成功した。
- 変更前後でJournal/sourceの37ケース、restoreの25ケースを比較し、結果とプロパティ読取順序が一致した。
- ネットワークを遮断した一時コピーで実Gitを用い、正常観測と識別情報不一致11ケースの結果・読取順序が変更前後で一致した。元のDemo Repositoryは変更していない。
- 初回Unit Testでは一時ディレクトリが別のGit Repository内だったため、安全なWorktreeの準備で2件が失敗した。Repository外の一時ディレクトリで修正後の全116件が成功した。
- 最終入力の結合SHA-256はRunner `e481cc26f6102d1df497adb8744cf35d0addb3b94e4252faf59a19bb1b26394d`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。反映先の入力と検証した隔離コピーが一致し、Runnerの `git diff --check` は成功した。

## 留保

- Git履歴の作成や外部操作を含む既存の全Integration／Release Gateは、この変更後には実行していない。上記の実Git確認はそれらの代替として扱わない。
