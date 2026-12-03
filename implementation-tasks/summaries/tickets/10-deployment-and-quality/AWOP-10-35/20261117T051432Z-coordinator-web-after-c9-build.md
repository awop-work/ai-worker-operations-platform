# Map承認修正後のWeb静的検査とBuild

- Worker: coordinator
- Outcome: local validation passed; acceptance pending
- Execution Repository: web、protocol
- Updated At: 2026-11-17T05:14:32Z

## 実施結果

- 修正後の現行入力と一致する隔離コピーで、Node.js 24.22.3を使用した全体LintとNext.js production Buildが成功した。Build中のTypeScript検査と9ページの静的生成も成功した。
- Lintはerror 0、既存テスト3ファイルに未使用型引数のwarning 15件だった。修正対象3ファイルの個別Lintはwarningなし。
- Buildの前後でsrc、tests、public、.githubとpackage、TypeScript、Next.js、ESLintの設定を実Repositoryと比較し、一致した。対象入力の結合SHA-256はテスト記録の `8e2d1ebfdc111b6580d6d03f75668dfde08578f54fdd203f5efe80ee0c831172` に対応する。

## 留保

- 隔離コピーのBuildでは複数lockfileの警告があり、Next.jsが隔離環境の上位directoryをtracing rootに推定した。Buildは成功したが、実環境での配布物検証やHosted CIを実行した意味ではない。
- 実ブラウザと正式受入は別途確認する。
