# Control PlaneのSupervisor提案の判定整理

- Task Groupの識別子・版・日時と、Worker提案のProject・Execution・種別・担当者・版を、それぞれ検査する形に整理した。判定順序と拒否動作は維持した。
- 関連19件と22通りの変更前後比較が一致し、対象の型検査、Lint、差分の空白検査が成功した。比較には異常値とPropertyの読取順を含む。
- 実DBを使う提案・予約の横断検証は未実施。Commit、Push、外部接続は行っていない。
