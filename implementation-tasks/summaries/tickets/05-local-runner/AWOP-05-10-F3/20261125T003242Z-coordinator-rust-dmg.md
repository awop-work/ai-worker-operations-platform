# AWOP-05-10-F3 Rust 版の署名済み DMG 生成

- 変更先は Runner の `xtask/src/{dmg,main,sign,verify}.rs`。署名済み App と付随する配布マニフェストから従来のファイル名の DMG と SHA-256 を生成する。HFS+、UDZO、ボリューム名、Applications リンク、Finder の表示設定を維持する。
- DMG を読み取り専用でマウントし、App と Keychain Bridge の同一プロビジョニングプロファイル、Developer ID、Gatekeeper、公証チケット、同梱 Node のバージョンと JIT を確認する。検証後に成果物を出力する。マウント解除を確認できない場合は作業用のマウント先とイメージを残す。
- Runner の実チェックアウトで Rust 1.99.1 の通常テスト 14 件と、実際に組み立てた未署名バンドルの検証 1 件が成功した。並列検証で発見したテスト用ディレクトリの名前衝突を修正し、通常テストを再実行した。
- 子タスクの報告は部分完了として回収した。上記の DMG 実装と検証は Coordinator がその後に行った。Developer ID による本署名、Apple 公証、実 DMG の導入は未実施。
