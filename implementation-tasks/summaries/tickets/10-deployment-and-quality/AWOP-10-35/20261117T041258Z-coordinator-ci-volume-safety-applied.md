# CI用DB起動時のボリューム保護

- Worker: coordinator
- Outcome: applied; acceptance pending
- Execution Repository: control-plane
- Updated At: 2026-11-17T04:12:58Z

## 変更内容

- 利用者の今回の直接反映許可を受け、共通DB起動Actionから、容量不足時の所有者を確認しないDocker volume一括削除と再試行を削除した。起動できない場合はログを出して失敗する。通常の起動、接続先設定、必須DBゲート、ジョブ固有コンテナの後片付けは変更していない。
- 正常起動と容量不足時の挙動を、実際のActionの起動シェルと偽Dockerで確認するTypeScriptテストを追加した。容量不足時はvolume操作と2回目の起動がなく、エラーが出力され、終了コード1となることを検証する。
- 変更したActionのSHA-256は `2ee5a563754265da9c40d32e77a15b0d3749542d8a4c5038a42207e83df0d6b3`、追加テストは `cce03d94de977eacb6c8031e7a29828553b67c995ea1dc2f67a4820867781e60`。

## 検証

- 隔離候補で実際のControl Planeテストビルドとimport書換え、対象テストのLintが成功。修正前は正常1件成功・容量不足1件失敗、修正後は2件とも成功し、skipはなかった。
- 通常のコンパイル済みテスト収集処理に、追加テストが1回含まれることを確認した。検査用に子プロセス起動は置き換えた。
- 反映後、現行Repositoryと検証済み隔離コピーのsrc、prisma、tests、scripts、.githubのパスと内容を連結したSHA-256はいずれも `2f6e220a03e3ae0b0ce6e9e331d470e53f29ba107f4a4bf7f48c85f80245a878`。対象Actionとテストは検証候補の個別ハッシュにも一致し、対象差分チェックが成功した。
- 実Docker、実DB、GUI、外部接続、他者データの削除は行っていない。変更前に得たC15単体26件やCritical DB 107件の結果は、その時点のスナップショットに帰属させる。

## 保留

- 自動再試行は失われるため、容量不足時は原因解消後の再実行が必要。実Dockerの容量不足とHosted CIは未確認。製品変更の正式受入と変更後の独立レビューは別に確認する。
