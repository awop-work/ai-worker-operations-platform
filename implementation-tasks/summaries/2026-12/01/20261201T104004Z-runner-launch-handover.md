# Runnerの常駐設定・停止・CLI解除の移植調査

- Worker　Coordinator
- Attempt　既存の試験ホームとビルドで旧TSとRustの起動・停止・CLI登録解除を一括比較
- Outcome　partial
- Execution Repository　spec
- Updated At　2026-12-01T10:40:04Z

XML宣言を除きDOCTYPEを残したmacOS常駐設定を旧版は読み込んで起動要求を出した。Rust版は入力を残して起動を中止した。通常の生成形式は両版で使える。CLI解除はシェル設定が0664または0660だと旧版で完了し、Rust版はCLIリンク削除後で止まった。試験ホームで同じ操作を再試行してもPATH設定が残った。停止中にPIDが変わった場合はRustが新しいPIDも次回確認し、旧版より確実に終了を待った。

設定生成12条件、読取り41条件、通常起動12条件、OS応答28入力、停止16条件、CLI登録10条件、解除18条件を比較した。照合が一部にとどまる旧実行時ソースは518件（Control Plane 431、Runner 87）。

[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)
