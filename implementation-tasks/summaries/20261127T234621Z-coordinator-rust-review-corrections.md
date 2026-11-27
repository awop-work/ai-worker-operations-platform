# Rust 移植候補の PR レビュー対応

## Runner の正式更新試験

0.1.31 と同じ版番号を使っていたため、通常の更新処理が新旧を区別できなかった。0.2.0 に更新し、npm、Cargo、配布 manifest の版を照合した。署名したアプリと DMG は Apple の公証を通過し、チケットを添付した。Gatekeeper と最終 DMG の SHA-256 を確認し、配布用メタデータが同じ版とハッシュで Control Plane の既存形式に適合することを確認した。[Runner PR #69](https://github.com/awop-work/awop-runner/pull/69)

macOS 26 の Apple Silicon Mac で、旧版が読み取れる合成の登録情報、操作 Journal、Task Checkpoint を用意した。DMG 上の正式な更新処理で 0.1.31 から 0.2.0 に切り替え、launchd が返した PID と PAUSED の応答を照合した。3ファイルは更新前後でバイト単位で一致した。候補を停止して 0.1.31 に戻し、旧版が同じ Runner ID、実行中の操作、Checkpoint を読めることを確認した。試験用インストールを回収し、実行前と同じ空の保存先とジョブ未登録の状態に戻した。

## Control Plane と Staging の切替条件

複数 Project の DB と各 Project の Artifact・削除記録を同じ整合点でバックアップする。暗号化済みファイルから元カタログなしで隔離復元する運用 CLI と、通常の接続を使い切った状態で Heartbeat・取消し・結果処理を検査する DB テストを追加した。旧形式の読み戻し、認証失敗と内容の改変を拒否する単体検証が通過した。[Control Plane PR #171](https://github.com/awop-work/awop-control-plane/pull/171)

Staging の基準版には実行直前の Lease 照会がない。G1-A では互換対応済みの TypeScript Control Plane の稼働コミットを照合する。Rust Control Plane への切替と切戻しは C10・O2 後の G1-B で実施する。実 Staging での受入は未実施。[互換性検証記録](../../docs/migrations/rust/compatibility-matrix.md)
