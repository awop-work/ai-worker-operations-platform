# Project範囲検査の通常エラー

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 実装・局所検証済み
- Execution Repository: control-plane

## 変更

Project範囲の拒否時に、Errorのcauseに固定コードを格納する処理を削除した。発行済みContextの確認、Project IDの照合、拒否順序と共通メッセージは維持した。不要になった内部コード定義を除き、関連テストを通常のErrorに合わせた。

## 検証

Project範囲・認可・Task受領に関する単体テスト80件、製品・テストの型検査、対象Lintと適用後の差分確認が成功した。独立レビューで発見された既存テスト2件の参照漏れを修正し、再レビューで追加の具体的な不具合は見つからなかった。実DBでの分離検証は最終段階に残る。
