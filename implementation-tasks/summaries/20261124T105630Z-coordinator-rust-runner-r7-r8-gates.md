# Runner Rust 移行 R7／R8 継続確認

## 対象

移行計画 §7 R7／R8 と §12。Runner は `codex/rust-runner-migration` の `84ab9b88b281` を基点とし、既存の未コミット差分を保持した。Protocol は `a716dbb4c079`、Control Plane の参照版は `26d9455`。

## 通常起動の残り

- 初期解析は [R7 の接続報告](20261124T101709Z-rust-r7-runner-analysis-service-slot-2-attempt-03.md) を受け入れ済み。既存の認証済み Session と Journal を使う。
- [Worktree ローカル認可](20261124T103102Z-rust-r7-runner-installed-worktree-authority-slot-1-attempt-01.md) は受け入れ済み。[Git アダプター調査](20261124T104327Z-rust-r7-runner-system-worktree-port-slot-1-attempt-01.md) は実装前に保留。Git フックと fsmonitor を無効化しても、リポジトリ設定のチェックアウトフィルターが外部コマンドを起動し得る。実 Worktree 作成には未接続。
- Control Plane の既存メッセージ受領経路は現在の HELD Lease と Session を検証し、空の `204` を返す。異なる成功応答と現在 Session 外の応答を拒否する [Runner 側の変更](20261124T105633Z-rust-r7-runner-lease-ack-slot-1-attempt-01.md) は受け入れ済み。応答に有効期限は含まれず、Command Claim の期限は別の値である。既存応答を Worktree 作成後まで有効な期限とみなす処理は適用していない。
- macOS の同じ端末で既存既定値の Rust と旧 TypeScript 制限プローブを比較した。両方で CPU 上限による終了が観測期限内に確認できず、`cpu-limit-not-observed`。メモリと実行時間の制限は確認できた。実 Task を開く判断には使っていない。
- Conversation の durable stop marker と同じ Session に限定した再送、[Artifact の内容・同意・Lease チェック](20261124T105713Z-rust-r7-runner-installed-artifact-composition-slot-2-attempt-04.md) は作業ツリーに反映した。[Conversation の通常起動設定と P6 の合成再送](20261124T110103Z-rust-r7-runner-installed-conversation-slot-1-attempt-04.md)、別 Task／Execution と照合中失効は個別の一時環境で検証した。Artifact の実ポート、Task の通常起動、任意設定時の Specification Intent を含む全体の受入は未了。
- 最新作業ツリーのコピーで、既に導入済みの Rust 1.99.1 を明示して offline locked 検証を実行した。ライブラリ125件、バイナリ1件、失敗0件、補助テスト2件は通常集計から除外。整形チェックも成功した。通常起動に未登録の Artifact 合成モジュールは個別検証に含めた。

## R8 事前検証

- 既存登録と v1 Journal を一時状態として用い、Rust の復旧関数を通したテストが10件成功した。停止未確認と旧版互換性未確認のケースではポインターを切り替えず、稼働後の切戻しでは旧版を選択しても最新 state を保持した。旧 TypeScript パーサーが同一登録、旧レコード、新規通知済みレコードを認識した。
- Rust の `stage-unsigned` と `verify-unsigned` を一時環境でビルドし、実際にコンパイルした arm64 の署名なし App を組み立てて検査した。App と Keychain Bridge の識別子、固定 Node／TypeScript と限定ブリッジを確認した。バージョン不一致を拒否した。単体テスト5件、Clippy の警告エラー化チェックも成功した。 [以前の署名なし検証](20261124T092033Z-coordinator-rust-r8-unsigned-smoke.md)
- 旧更新経路は停止失敗後にも旧 snapshot を戻し得る。旧アンインストール経路では停止結果の観測が残る。実導入・切替は保留し、製品側の導入・更新・アンインストール、通常CIへの組み込み、署名、notarization、DMG 導入、実 Keychain の検証は未了。

既存の作業ツリーと設定を保持した。コミットと公開操作は実施していない。最初の安全性チェックで中断された具体的な判定理由は、確認した履歴から特定できなかった。
