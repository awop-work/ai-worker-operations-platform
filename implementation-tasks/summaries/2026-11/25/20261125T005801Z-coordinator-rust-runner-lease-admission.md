# Runner 実行直前の Lease 確認

- 既存 Runner と v1 API の互換を維持する Lease 照会を追加する方針は利用者確認済み。Runner の候補では、未開始 Task の Worktree 準備前と準備完了後に Control Plane へ照会し、実行直前に Task・Session・コマンド・payload digest・単調時計の期限を再確認する。状態を保持した既存 Task の再送には Worktree を作り直さない。Cancel の処理枠と既存 Heartbeat を維持する。
- 共有 Protocol の候補を使った Runner の合成テスト 3 件が成功した。通常の実行・Session 置換、Worktree 準備中の Cancel、Worktree 準備後の Lease 取消しを確認した。候補の差分検査は Runner の実リポジトリで成功した。差分の SHA-256 は `b94ada9b200a`。
- Control Plane の候補は型検査と関連単体テスト 31 件が成功した。専用の PostgreSQL 16 テスト DB でも `STARTING` の実行と `SENT` のコマンドに対応する有効な `HELD` Lease の照会に成功した。payload 不一致、期限切れの拒否、照会前後で対象コマンドと Lease の行が等しいことを確認した。テストは使い捨てスキーマを使い、終了時に削除した。実サービス同士の疎通は未実施。Control Plane 差分の SHA-256 は `e231df1f4ef9`。
- 固定版の準備用に、Protocol 基点 `a716dbb4c079` へ適用できる差分を用意した。適用後の19ファイルがローカル検証済みソースと一致することを確認した。差分の SHA-256 は `e96138a1d2e2`。
- 互換の照会契約を含む Protocol の固定リビジョンが未確定のため、Control Plane と Runner の依存先、および実 Runner の Task 実行経路は未切替。Runner の手動更新・切り戻し、Task 操作と会話の CLI、実行時の Artifact 送信、署名済み DMG の実機受入が残っている。
