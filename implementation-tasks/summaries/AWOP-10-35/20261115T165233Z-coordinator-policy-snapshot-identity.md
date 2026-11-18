# 権限Snapshotの対象照合

- Executionに結び付くOwner、Provider、アカウント、権限とその版の照合項目を整理し、再送時の同一判定を読み取りやすくした。
- 別Project・異なる権限の拒否と監査失敗時のrollbackを含む単体8件、隔離スキーマでの実DB結合4件、型検査、Lint、差分チェックが成功し、skipはなかった。
