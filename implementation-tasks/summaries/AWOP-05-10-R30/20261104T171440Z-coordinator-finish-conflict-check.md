# Setup transaction-finish conflict check

- 対象: AWOP-05-10-R30 の transaction 終了時の競合処理。
- 方法: 最終編集後にコンパイルされた Setup と、外側 transaction の終了時に Prisma の既知エラーを返すローカルの fake を使用した。
- 結果: P2034 は 3 回の試行後に競合結果となった。P2002 と P2010/40001 はそれぞれ 1 回で例外として伝播した。従来コードは 3 種類とも外側 transaction の catch で競合として処理していた。
- 対象版: Setup source SHA-256 `da9c5d5662b994db10ac43584dd8cc2a1e46ae9f8926f0fcde221f4e8caea40d`、コンパイル結果 SHA-256 `3a3a48ed57e2bbea4c1a78621d64703b420092dc878eee896342afda3c497b54`。
- 限界: fake は Prisma と PostgreSQL の commit、rollback、競合時の実際の保証を証明しない。実 DB の検証は最終グループで行う。
