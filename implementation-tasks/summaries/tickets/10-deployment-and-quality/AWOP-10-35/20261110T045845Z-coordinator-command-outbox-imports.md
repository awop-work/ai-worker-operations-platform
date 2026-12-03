# Command Outboxの未使用importを整理

- Control PlaneのCommand Outbox関連9ファイルから、分割時に残った未使用import 344件を削除した。認証・認可、Transaction、状態遷移、再送・stale処理には手を加えていない。
- 対象TypeScriptの生成JavaScriptは変更前後で完全一致した。受領・Outbox・再送・stale判定の既存ユニットテスト32件、対象型検査、差分チェックが成功。対象Lintはエラー0件で、初期化処理の副作用を伴う既存の未使用値警告1件は残した。
- 実DBを含む横断検証は最終段階で実施する。
