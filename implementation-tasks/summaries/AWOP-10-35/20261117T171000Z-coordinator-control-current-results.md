# Control Planeの現行入力に対する回帰検証

- Worker: coordinator
- Outcome: partial; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T17:10:00Z

## 検証

- Control Planeの入力結合SHA-256 `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対応する隔離コピーで、RepositoryのコンパイルとWebビルドが成功した。
- 通常テストは362ファイル、2,897件成功、失敗・中断0件、skip 320件。Git履歴を作る3ファイルを除外したため、全件実行とは扱わない。
- Critical DBの22ファイル中、Demo用Git履歴を作る1ファイルを除く21ファイルを移行済みの専用PostgreSQL 16で実行した。テスト本体107件は成功したが、1ファイルの終了処理はDBリセットCLIが検証用コピーにないため失敗した。同じ入力のビルド成果物を補い、そのファイルを再実行して5件と終了処理が成功した。両実行ともskipは0件で、再実行の共通TAPガードは成功した。
- Browser APIのDB結合テストは5ファイル16件成功、失敗・skip・中断0件、共通TAPガード成功。これは画面操作の確認ではない。
- 5 Repositoryで `git diff --check` が成功した。

## 留保

- 通常テストとCritical DBは除外・skipを含む。Hosted CI、Git履歴を作る対象、署名済み配布、およびこれらの結果による正式受入は、この記録では成功を主張しない。
