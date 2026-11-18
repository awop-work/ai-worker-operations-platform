# 取消結果の再送・受領照合

- 保存済み結果とRunnerの結果について、それぞれ対象・操作・Claim・Bindingが一致する項目を一覧に整理し、一度だけ呼ぶ判定関数を除いた。Claimの期限・Session・Remote側の先行条件は維持した。
- 操作、Task、Snapshot、対象、種類、順序、Digest、試行、Repository、Bindingの10項目が異なる結果を実DB経由で拒否し、その後の正しいCloseとDeleteが成立することを確認した。関連単体22件、隔離DB結合1件、型検査・Lint・差分チェックが成功し、skipはなかった。
