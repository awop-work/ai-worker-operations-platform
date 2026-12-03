# AWOP-09-22-C1 CLI の接続断からの実行再開を Rust へ移植

CLI の Session 断で担当者の対応を待つ Task は、旧 Session の終了と Lease の解放、新しい Session、現行の承認と競合判定を照合して再開する。

隔離 PostgreSQL と認証付き HTTP で、旧 Session、Lease 保持中、古い競合判定、手動一時停止の状態を拒否した。条件をそろえた同時再送で開始指示と新しい実行は1件ずつとなり、元の Claim と変更予約を保持した。
