# Protocol CI候補の入力照合

[npm11.9.0の比較](./20261023T031000Z-coordinator-pack-lifecycle.md)に使った検証用Sourceと、登録Repositoryの現在Sourceを突合した。

照合対象は`.nvmrc`、`package.json`、`tsconfig.json`、`index.ts`と、`common`／`browser-api`／`runner-api`／`tests`配下の全`.ts`で、59ファイル。Repositoryからの相対パスを昇順に並べ、各項目のUTF-8相対パス＋NUL＋内容bytes＋NULをSHA-256へ順に渡す。両方とも0eedfd0260f5eb2fddcc0e975c52447a2ffc9064cac0de17d9ba5796a3bf274eとなった。

このHashはCI Workflowを対象に含めない。Workflow変更により、先の65ファイルHashだけが変わることと、テスト・Build入力が変わることを混同しない。登録Repositoryへの今回の変更は、独立Typecheck Stepの削除と、最後のpackコマンドへの--ignore-scripts追加だけを許可する。npm testはその前に残り、public prepareはpackage.jsonに残る。既存の契約抽出・Node更新と、別のCI用Worktreeは保持する。

同一入力の189 TestとPackage比較は実行済みの証拠を再利用し、確認担当はこの59ファイルのHash、Packageと公開入口、Workflow差分、diff checkを確認する。Git Consumerの実再InstallやHosted CIの成功は未確認のままとする。
