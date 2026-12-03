# Request の Runner 待機状態整理

- 対象: Control Plane の Request Plan 制御。
- 内容: Runner 接続状況と待機理由を有限の型で表し、到達しない失敗分岐と利用しない引数を削除した。Project と Runner の所有者、世代、Session の検証は維持する。
- 検証: Control Plane テストの型検査・ビルド、Request の Unit 107 件、対象 ESLint、差分チェックが成功。初回入力の有無を含め、オフライン・一時停止・利用不可・Binding 無効の各待機理由と送信しないことを確認した。
- 未完了: リファクタリング全体の最終検証・受入と Hosted CI はこの記録の対象外。
