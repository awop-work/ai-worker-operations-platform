# 初期解析のGit情報照合

- Runnerの`src/analysis/analysis-draft-parser.ts`で、初期解析の変更操作とGit Treeの同一性をそれぞれ確認し、既存のTree entry同一性を再利用した。入力時に保証済みのNode種別と重複する確認、および統合済みEntryの一意性確認と重なる検査を除去した。既存の不正入力拒否と公開Draftの内容は維持する。
- `tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts`で、Treeとmode・object ID・種別が異なる変更、重複・欠落、不正な操作、空Tree、Draft再読込を確認した。変更前後とも対象4件が成功し、skipはない。
- 現行入力の隔離コピーで製品とテストのTypeScript型検査が成功した。反映後に対象2ファイルが検証済みの内容と一致し、`git diff --check`が成功した。実Gitを使う既存Integrationは最終検証に残る。
