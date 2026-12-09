# AWOP-04-13-C4 公開HTTP競合試験のシードを検証

- Worker: coordinator
- Attempt: 手動検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T05:28:09Z

## 実行結果

既存の隔離PostgreSQLで、初期計画テストの合成シードを投入し、同じトランザクションで後処理した。正しいマイグレーションの参照先は `prisma/migrations`。公開HTTPを使う競合試験は未実装。

## 検証

- `project_deletion.rs` の順序をもとに、76テーブルの削除順と現行DBの外部キー305件を照合した。削除を制限する外部キーの順序逆転は0件だった。
- 既存テストと同じシードで、最初は `projects` の削除が自動作成された `project_automation_settings` によって拒否された。この合成プロジェクトの設定行も削除対象に含めると、シード・削除・不在の確認まで成功した。両方の試行とも恒久データは変更していない。

## Follow-up

- 確認した後処理を使い、コミットとロールバックを同じ公開HTTPの競合試験で検証する。Workerの第4試行では変更がなく、対象名の試験は0件だった。[第4試行の報告](20261205T040223Z-slot-1-attempt-04.md)
- 現行改訂の再試行理由は、Jevが `VALIDATION_GAP` と判定し、閾値未満だった。既存データを残さず後処理できる根拠は得られた。通常の認証から最終枠を争う試験そのものは未検証で、再割り当ては保留中。
