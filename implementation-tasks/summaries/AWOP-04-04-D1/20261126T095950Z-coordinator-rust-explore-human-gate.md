# AWOP-04-04-D1 調査完了と Human Gate の Rust 移植

旧 Control Plane の Explore 受理に合わせ、証跡と調査限界を確認した Supervisor が人の判断を選んだ場合は、担当者宛ての Human Gate と Explore Task の `DONE` を同じトランザクションで記録する。

隔離 PostgreSQL に保存済みの調査結果を用い、Runner 結果の受理後に担当者宛ての Gate が1件だけ開き、元の調査 Task が `DONE` になることを確認した。既に未解決 Gate がある場合は受理を拒否した。Rust の整形、Clippy、通常の全体テスト、差分検査に成功した。実 Runner との統合は今回の検証範囲外。
