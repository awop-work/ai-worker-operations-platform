# AWOP-09-21-C10 AI CLI 実行の監査を Rust へ移植

通常の結果と Workflow 結果の既存 Provider／Adapter 情報を照合する。CLI 認証条件を確認し、実行にひも付く既存形式の監査を同じトランザクションで保存する。

隔離 PostgreSQL で、未認証結果の拒否、結果再送時の監査重複防止、範囲追加で停止した Workflow の監査を確認した。監査は Provider と Adapter の識別子、実行、既存ポリシー版を記録する。
