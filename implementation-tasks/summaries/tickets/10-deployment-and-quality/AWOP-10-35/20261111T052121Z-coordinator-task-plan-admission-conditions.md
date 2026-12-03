# Task Plan投入時の条件整理

- Task Planと承認済みContract、Task一覧、Supervisor提案の整合性確認を、それぞれの対象ごとに整理した。判定順と異常時の拒否は維持した。
- 提案のRequester・Project・Request・Contract・Plan・Task件数が一致しない場合、DBアクセスや副作用の前に拒否されることを確認した。変更前後の関連テスト81件、型検査、ESLintと差分チェックが成功した。
- 実DBを使う最終検証は残る。
