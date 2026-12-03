# Control Plane の入力・整合性判定の整理

- 対象: AWOP-10-35、Project Settings、初期解析の Runner 境界、Contract Draft。
- 長い複合条件を対象ごとの判定に整理し、Draft 識別子の重複した検証を共通化した。Project・Repository・Binding・Map・Request の照合順と失敗時の動作を維持した。
- 変更前後の 654 通りで判定結果とプロパティ参照順が一致した。関連テスト 51 件、型検査、Lint、差分チェックが成功した。
- 独立レビューで具体的な回帰は見つからなかった。実 DB の競合・ロールバックと横断検証は最終工程で実施する。コミット・PR 作成は行っていない。
