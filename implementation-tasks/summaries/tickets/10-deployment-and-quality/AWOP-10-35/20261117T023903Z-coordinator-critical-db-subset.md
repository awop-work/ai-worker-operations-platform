# 現行Critical DBテストの局所実行

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T02:39:03Z

## 実施結果

- 現行Critical DB Gateの22ファイルのうち21ファイルを、所有する移行済みPostgreSQL 16でまとめて実行した。107 pass、fail／skip／cancel／todo 0、共有TAP guard成功。ローカルに存在するDBイメージを使用し、検証用Containerは所有ラベルを確認して終了した。
- 会話配送テストの旧エラー判定を修正した後の実行である。修正前は同じ対象107件のうち1件が失敗しており、その原因と修正は別の実行Summaryに記録した。
- 残るDemo fixtureテストは実行中にGit commitを作成するため、今回のローカル検証では実行していない。21ファイルの成功を全22ファイルの成功と扱わない。
- 実行前後にControl Planeのsrc、prisma、tests、scripts、.githubをパスと内容で照合した結合SHA-256は `62f13d0cb2ce3b8236afe86013b247ac42eb19899e1627e776c4506edc6d637e`。Protocolのcommon、browser-api、runner-apiの結合SHA-256は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。検証は隔離コピーと新規所有DBで行い、既存DBは使用していない。

## 残る作業

- 未実行のDemo fixtureとその他の必要な最終検証を、実行済みの範囲と区別する。Hosted CIの結果や速度はこの記録に含めない。
- 独立レビューと正式受入は別に確認する。
