# 保存・監査境界の判定整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: control-plane

## 変更

Runner設定、バックアップ保存先と暗号化、初期Mapノード、Map変更の対象Versionと統合Evidence、Provider権限の監査Versionを、それぞれの判断として明確に検査する。初期Mapの既存ノードと新規作成ノードは、それぞれ元の読み取り順と拒否を維持する。

## 検証

- 関連型検査、ESLint、差分検査が成功した。
- 関連テスト165件が成功した。正常・不正入力690通りで変更前後の結果とプロパティの読み取り順を照合した。
- 実DBのMap更新・認可検証は横断検証時にまとめて実施する。
