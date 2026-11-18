# Task Plan 配列入力の検査整理

- 対象: AWOP-10-35 の Task Plan 入力境界。
- 変更: constraints／nonGoals、Task 入力、Task 依存関係で重複していた配列の長さ・キー・要素 descriptor 確認を共通化し、それぞれの値検査と重複拒否は元の順序で行う。穴や accessor を持つ配列は引き続き拒否する。
- 検証: 通常入力、不正値、穴、余分なキー、accessor、Proxy を含む102通りで変更前後の結果・descriptor 読み取り順が一致。関連テスト161件と追加した安全境界テストが成功。分離した実 DB の Task Plan 保存・依存関係6件、型検査、対象 Lint、差分空白検査も成功し、必須スキップはない。
- 未完了: 他の独自エラーと横断検証は引き続き対象。Formal acceptance、Hosted CI、Commit、Push は実施していない。
