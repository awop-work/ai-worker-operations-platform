# Claim再送照合の条件整理

- Worker: coordinator
- Outcome: scoped implementation and local checks completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T16:53:15Z

## 変更

- 再送Command、実行、Claim、Lease、Reservationの照合を対象ごとの判断に整理し、単発の7クロージャを削除した。属性の読取順、短絡、JSON比較とエラーの優先順位を維持した。
- 不完全な保存行の検査は先に残し、無効化済みCommandでは照合処理を呼ばない。Transaction、ロック、書込みと二重受領防止は変更していない。
- 独立レビューは候補と現行コードを比較し、具体的な回帰や不要な中継を報告しなかった。レビュー報告の正式受入は別途保留。

## 検証

- 対象Unit Test 2ファイルは31件成功、skipなし。Repository型検査、対象Lint、`git diff --check` が成功した。
- 変更前後の53ケースで不一致・不完全行・getter例外の結果と読取順が一致した。全項目一致の比較は、未発行bindingの検証まで到達することを確認した。
- 専用PostgreSQL 16でClaim Reservationと同一Taskの競合・再送を含む2 Integration Testを実行し、20件成功、fail・skip・cancel・todoは0。共通TAPガードも成功した。
- 反映先と検証済みコピーの入力が一致した。結合SHA-256はControl Plane `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。

## 留保

- 上記は対象範囲の検証であり、変更後の通常テスト全体、Critical DB全体、Hosted CIや正式受入の成功を示さない。
