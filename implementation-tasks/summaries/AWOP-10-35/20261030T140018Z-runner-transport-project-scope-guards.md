# Runner Transport・Project認可の条件整理

- 目的: 混在していた識別子、状態、世代、期限、再送内容の判定を整理する。
- 変更: Control Planeの `src/control-server/runner-transport/task-transport.ts` と、`src/control-server/authorization/project-scope-browser.ts`、`src/control-server/authorization/project-scope-runner.ts`。既存の判定順序、短絡、拒否結果とDB副作用を維持した。
- 検証: Transport関連Unit 56件、Project認可Unit 24件、Project認可の実DB 2件、安全停止と結果再送の実DB 18件が成功し、skipはない。対象lint、Control Plane Test型検査、差分検査が成功した。認可処理の変更前後でも同じ実DB 18件が成功した。
- 全体検証: Transport変更後のControl Plane `npm run check` は成功し、通常テスト2,334件が成功した。DBを要する321件は通常実行ではskip。Project認可の追加整理はこの全体チェック後に反映し、上記の対象Unit・実DB・型検査で確認した。
- 残作業: 他の部分的な条件整理と、すべての修正が揃った後の横断検証・受入を継続する。
