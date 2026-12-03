# Runner Rust 移行の起動経路と Lease 照会

対象は移行計画 §7。Runner `84ab9b8`、Protocol `a716dbb4`、Control Plane `26d94557` を基準に、既存の未コミット差分の上で作業した。

## 作業ツリーへ反映した変更

- Runner の `xtask` で Rust 本体、Swift Host、TypeScript 解析ブリッジを組み立て、通常 CI で固定 Rust のビルドと未署名 App を検証するようにした。macOS arm64 のローカルで CI の追加手順を抽出し、App の組み立て、CLI、合成ソースの CodeGraph v1 を確認した。 [組み立て](20261124T135835Z-rust-r8-runner-assemble-unsigned-slot-1-attempt-01.md) [CI](20261124T141825Z-rust-r8-runner-unsigned-ci-gate-slot-1-attempt-01.md)
- 既存の App の起動操作と登録後の起動を Rust に接続した。テストでは既存の LaunchAgent、安定した CLI リンク、管理対象の PATH 設定を維持し、以前のプロセスの停止が確認できなければ起動を保留した。使い捨てホームと模擬 launchctl で7件成功した。担当スロットからは候補にアクセスできなかったため、Coordinator が検証済みの4ファイルを適用した。 [適用前の担当試行](20261124T142719Z-rust-r8-runner-native-installed-start-slot-3-attempt-03.md)
- Runner の手動 Artifact プレビューの入力互換を補正した。実装と検証は正式 Ticket の作業記録に記載した。 [AWOP-09-08-C1 の補正](../../tickets/09-interface-and-artifacts/AWOP-09-08-C1/20261124T171237Z-coordinator-rust-preview-compatibility.md)
- 承認された内部 Lease 照会の閉じた v1 スキーマと TypeScript／Rust の検証を Protocol に追加した。統合 OpenAPI、生成型、両言語の適合テスト、契約ダイジェストも更新した。実際の変更19ファイルが、TypeScript 257件と Rust 37件が成功した候補と一致した。既定で除外される既存 Rust テストが1件あった。オフラインのパッケージ照合でも型と実行ファイルの同梱を確認した。 [初回実装報告](20261124T141649Z-rust-r7-runner-lease-check-protocol-slot-2-attempt-01.md)

## 検証と引継ぎ

- 上記の Runner 変更を含む使い捨てコピーで、固定 Rust の全ワークスペーステスト162件が成功した。3件は既定で除外。初回は sandbox が一時 Journal 等の書き込みを拒否したため、承認を得て使い捨てコピーで再実行した。実ユーザーの LaunchAgent、Keychain、サービスは操作していない。
- Runner の Lease クライアントは、更新した Protocol を読み込む隔離コピーで3件のテストが成功した。照会の相関、期限切れ、Session／Credential／Scope の変更による拒否を確認した。Control Plane の認可と通常起動への接続は引き続き検証が必要。既存の固定バージョンは両利用側で維持している。
- 通常起動での Task 実行、会話・Workflow、自動送信、インストール／更新／アンインストール、署名済み DMG の公証と実機での切戻しは受入前。署名に必要な Developer ID Application と公証プロファイルは、この時点で検証機に設定されていない。コミット・公開・デプロイは行っていない。
