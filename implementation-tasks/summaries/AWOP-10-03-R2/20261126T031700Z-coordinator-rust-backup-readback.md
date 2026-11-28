# Legacy BackupGeneration の読み戻し

- 既存テーブルから Project 内の成功世代を読み、保存済みの DB と Artifact 本体、Manifest、削除記録を照合する。Checksum、実体の件数、識別子、同一整合点、バージョン、世代を確認する。
- 隔離 PostgreSQL で Rust の保存から読み戻す経路、完全一致の再送、別 Project と異なる実体を拒否するケースを確認した。合成データはロールバックした。
- 実環境の取得元の接続と、保存世代を起点に DB・Artifact 実体まで戻す運用手順は未受入。外部転送は実行していない。
