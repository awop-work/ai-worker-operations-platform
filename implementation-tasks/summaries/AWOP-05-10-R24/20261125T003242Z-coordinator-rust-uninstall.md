# AWOP-05-10-R24 Rust 版のアンインストール

- Swift の既存 `--app-onboarding-uninstall` 呼び出しを Rust に接続した。OS アカウントのホームを参照し、固定のインストール領域と既存 LaunchAgent を確認する。停止を確認後、既存の自己登録解除を使う。登録済み Runner では同一登録の解除記録を確認してから対象 Credential、CLI リンク、配布物を削除し、最後に専用状態を削除する。
- Runner の実チェックアウトで installation のテスト 14 件が成功した。うちアンインストールの合成テスト 3 件で停止失敗、解除失敗、解除記録なし、Credential 削除失敗、部分削除後の再試行、リンク越境の拒否と Worktree の保持を確認した。
- 子タスクの2回の報告は Cargo のキャッシュ不足でコード変更がなく、変更要求として回収した。上記の実装と検証は Coordinator が明示的なオフラインキャッシュを指定して行った。実機の LaunchAgent 停止、Keychain 削除、登録解除、Applications の App 移動は未実施。
