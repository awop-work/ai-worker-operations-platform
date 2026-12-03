# Runner の CLI と Lease 照会の検証

## Runner 作業ツリー

- 既存の CLI `register` と `reauthenticate` を Rust の登録処理につないだ。引数、公開する登録項目、Keychain 保存失敗時のロールバックを合成データで確認した。 [AWOP-05-02-C1](../../tickets/05-local-runner/AWOP-05-02-C1/20261124T172225Z-slot-1-attempt-01.md)
- App 起動の移植では、旧版の独立した CLI 起動ハンドラーを当初拾えていなかった。CLI `start` を同じ Rust 起動処理へ接続し、`help` と `--help` の旧出力を移した。実バイナリで両方のヘルプと不正な起動引数の終了コードを確認した。起動成功パスは従来の使い捨てホームと模擬 launchctl の試験を参照する。 [起動経路と検証](20261124T171237Z-coordinator-rust-runner-r7-r8-lease-and-start.md)
- App のアンインストール時に使うサーバー登録解除を Rust に移した。通常登録を無効化してから再試行用の状態を保持し、HTTPS の 204 と同じ binding を確認した場合だけ解除記録を保存する。合成テスト4件が成功した。実際の App アンインストールへの接続とローカル削除は未了。 [AWOP-05-10-R43](../../tickets/05-local-runner/AWOP-05-10-R43/20261124T172501Z-slot-1-attempt-01.md)
- Rust の署名ツールに App の署名と公証の処理を追加した。実際の証明書や Apple サービスは使っていない。 [署名処理](../../tickets/05-local-runner/AWOP-05-10-C0/20261124T173212Z-coordinator-rust-app-signing.md)

## Lease 照会の隔離検証

- Protocol `a716dbb4` の作業ツリーに厳格な Request／Proof を追加した。変更19ファイルは検証済み候補と一致した。TypeScript 257件、Rust 37件、別途選択した既存の Rust／TypeScript 間の往復試験1件が成功した。登録済み作業ツリーでも新しい Rust 契約テストが通った。担当スロットで Rust テストが中断した試行の報告受入は保留。 [担当試行](20261124T172207Z-rust-r7-runner-lease-check-protocol-slot-2-attempt-03.md)
- Control Plane `26d94557` の隔離コピーで、既存の Claim が返す形式から発行済み Command を同じトランザクション内で照合する処理を検証した。登録・権限・Lease の期限、応答相関、既存の Claim とメッセージを含む31件が成功した。実 DB の試験は未実施。
- Runner の隔離コピーは実行直前の Lease 照会に同じ Protocol を使う。期限切れ・不一致・認証変更の拒否を含む3件が成功した。`validForMs` はリクエスト開始時刻から保守的に計算する。通常 TaskHost への接続、同じ固定 Protocol 版での配布、実タスクでの検証は未了。

両利用側の既存依存ピンと普段使うサービスの設定は維持した。外部へのリリース、コミット、プッシュは行っていない。
