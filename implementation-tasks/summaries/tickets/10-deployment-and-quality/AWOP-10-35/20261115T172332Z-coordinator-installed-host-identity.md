# Runner HostのOwner・Session照合

- 初期解析、Workflow、Task監視のOwner・Claim・Session照合から、一度だけ使う判定関数を除いて直接確認する形に整理した。判定順と復旧世代の取得順は維持した。
- 別Owner・Runner・Session世代を初期解析で拒否する確認を追加した。Host関連単体16件、ローカルHTTPS結合3件、Runner型検査、差分チェックが成功し、skipはなかった。
