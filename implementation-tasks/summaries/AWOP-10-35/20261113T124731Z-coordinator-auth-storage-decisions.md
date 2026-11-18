# 認証と保存口の判定整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: control-plane

## 変更

Pairing Codeの読取時に行うdigest用途・Version検証を維持し、正規化済みレコードに対する重複検査を除いた。認証のdigest比較、状態、Origin、Restore Generation、Runnerの判定順は維持した。Clarifying QuestionとCommand OutboxのDB操作口、およびバックアップ成果物の照合を個別の判断に整理した。

## 検証

- 関連型検査、ESLint、差分検査が成功した。
- 関連テスト159件が成功した。破損したdigest用途・VersionではPairing Codeを消費しないことを確認した。
- 認証・保存口176通りで変更前後の判定を照合し、入力読取順も比較した。正規化済みの固定フィールドについては冗長な再読取を除いた。
- 実DBによる認可・競合検証は横断検証時にまとめて実施する。
