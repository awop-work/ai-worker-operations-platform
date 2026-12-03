# AWOP-04-07-D1 検証後の実装再計画を Rust へ移植

Verifier の不合格または Evaluator の非 PASS を受けて、担当者の Supervisor が実装へ戻す既存の分岐を移した。保存済みの結果、現在の契約・Lease・変更予約・Worktree を照合し、同じ Execution の開始指示と工程履歴を結果と同じトランザクションで記録する。

隔離 PostgreSQL の Verifier 不合格ケースでは、古い Request 版の提案を拒否した。正しい提案の再送でも開始指示と履歴は1件ずつで、指示には更新済み Lease と同じ実装範囲が含まれた。Rust の整形、Clippy、通常の全体テスト、差分検査に成功した。実 Runner との統合は今回の検証範囲外。
