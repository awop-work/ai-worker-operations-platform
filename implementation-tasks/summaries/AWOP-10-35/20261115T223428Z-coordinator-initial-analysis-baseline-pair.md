# 初期解析の基準Map照合

- 初期解析、解析Bindingの読取、Baseline Draftの読取で重複していたMap VersionとDigestの組み合わせ判定を共通化した。両方なし・両方ありを許可し、不一致は従来どおり拒否する。
- 関連Unit・結合45件、専用DBでの保存・ロールバック・認可・再送33件、型検査、対象Lint、Architecture境界検査、差分確認が成功した。
