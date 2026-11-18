# Conflict入力・Reviewの中継整理

- Conflict入力の検証を実装本体へ直接つなぎ、同一処理を呼ぶだけの別名と関数を削除した。Conflict Reviewも既存の検証本体を公開し、中継だけの関数と未使用の別名を削除した。
- Project境界、Snapshotの整合・世代確認、入力と結果の照合順序は維持した。既存の関連Unit 39件とReview関連9件、TypeScript検査、対象ESLint、差分形式検査が成功した。反映後の`src`と`tests`は型検査済み候補と一致した。
- 実DBを使うConflict・Mapの既存検証は最終一括検証に残す。Conflict入力自体の独自Error整理はこの変更に含まれていない。
