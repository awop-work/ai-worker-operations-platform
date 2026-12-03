# Requestの計画・Runner照合

- 計画のレビューと修正で重複していた承認済みContextの照合を共通化した。CLIの開始要求の再送と、結果受領時のRunner・Session照合も、それぞれ一つの判断に整理した。
- Project、Requester、Runner所有者、Bindingの不一致と、未承認・別Request・別ContractのContextを両経路で拒否し、後続の保存やRunner送信へ進まないことを確認した。
- 対象の型検査、Lint、Request・Transportの関連テスト、および変更前後の同一テストが成功した。実DBを使う統合検証は横断確認時にまとめて実施する。
