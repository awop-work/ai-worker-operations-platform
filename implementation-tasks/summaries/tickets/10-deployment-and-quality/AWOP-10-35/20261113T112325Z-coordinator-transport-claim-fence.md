# Task Transport の Claim／Lease 判断整理

通常受領と取消後の安全停止で共通する Claim の Runner・世代確認を統一した。両経路の状態・Lease 条件と検査順は維持する。Cancel の復旧世代検証は、意図的に Error を投げて捕捉する処理を外した。

型検査、ESLint、関連テスト100件が成功し、Claim／Lease の60通りで変更前後の結果と読み取り順を比較した。差分の空白検査も成功。実 DB の競合・rollback 確認は後続で行う。
