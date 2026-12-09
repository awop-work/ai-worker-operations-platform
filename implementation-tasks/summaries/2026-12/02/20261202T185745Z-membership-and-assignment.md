# メンバー・タスク担当者のTS／Rust比較

- Worker: Coordinator
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-02T18:57:45Z

## 実行結果

旧Control Plane 26d9455とRust版81a55d6で、担当者GETを96条件、参加解除・退会・ロール変更を72回、初回受領後の担当操作を14条件比較した。同じローカル試験DBを使い、一時的な変更をロールバックした。8ソースを判定し、全874ソースのうち未確定は148件から140件に減った。

## 変更と検証

比較表と根拠を docs/migrations/rust/2026-11-30-parity/member-access-and-assignment.md に記録した。条件表・固定版参照・ソース台帳と履歴の集計を照合した。

## 所見と引継ぎ

保存済みの閲覧者権限にタスク実行を許可した場合、担当者を閲覧者に変える3条件で旧503・Rust200。担当者GETは96条件、管理者による参加解除は37回とも応答と確認項目が一致した。初回受領の履歴はRust版だけに残った。Control Plane 117件、Runner 23件の照合が残る。
