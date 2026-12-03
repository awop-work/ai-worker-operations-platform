# Membership と Remote Cancel の条件整理

Membership の Project 権限変更用 callback について、port 自体の型と使用可能な callback の確認を分けた。必須設定時に全 callback を要求する既存条件は維持した。

Remote Cancel の対象照合を、対象 Binding・Project と Task・Execution・Snapshot の確認に分けた。照合順と、不一致時に Command を返さない動作は維持した。

追加した境界ケースを含め、変更前後とも Membership 8 件と Remote Cancel の claim 3 件が成功した。型検査、対象ファイルの ESLint、差分チェックも成功した。独立レビューで具体的な回帰は見つからなかった。

実 DB と実 Runner を通す結合確認は、残りのコード整理後にまとめて実施する。レビュー報告の正式受入は評価待ちである。
