# Map・復旧・ポートの条件整理

- Worker: coordinator
- Outcome: scoped implementation and local checks completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T16:37:40Z

## 変更

- Mapの進捗・DraftとRepository選択を、それぞれの入力や整合性の判定として整理した。
- WAITING復旧時の期待識別子、Claim・Lease・Sessionの条件を判断単位にまとめた。復元前後のGeneration、拒否理由と評価順は維持した。
- Initial AnalysisのRepositoryポート検査と、Runner設定のPrisma delegate検査を整理し、任意メソッドの再読・getter例外・DB例外の区別を維持した。
- 反映前の独立レビューは4ファイルの候補を現行ソースと比較し、具体的な回帰や不要な中継を報告しなかった。レビュー報告の正式受入は別途保留。

## 検証

- 対象Unit Test 7ファイルは116件成功、skipなし。WebとRepositoryの型検査、4ファイルのLint、`git diff --check` が成功した。初回の型検査で候補の型絞り込み不足を検出し、修正後の2種類の型検査が成功した。
- Map 50、復旧25、ポート19、設定delegate 20の計114ケースで、変更前後の応答・例外・プロパティ読取順が一致した。
- 専用PostgreSQL 16で復旧・Map・Runner設定の3 Integration Testを実行し、18件成功、fail・skip・cancel・todoは0。共通TAPガードも成功した。
- 反映先と検証済みコピーの入力が一致した。入力の結合SHA-256はControl Plane `2df47e82dcbb0a13a6dd9b7a3689476c980e290fe091bde8862902a84b2a2cd6`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。

## 留保

- 上記は対象範囲の検証であり、変更後の通常テスト全体、Critical DB全体、Hosted CI、正式受入の成功を示さない。
