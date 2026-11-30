# Runner R5・R7 の再開と受入

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T10:20:31Z

## 実行結果

Runner の基準は `84ab9b88b281`。Rust 移行ブランチの既存差分を保持した。R5 承認済み Planning と Specification Intent のローカル境界、R7 初期解析の起動経路を受け入れた。実サービス全体の統合と R8 の導入・配布は後続タスクで管理する。

## 検証

- 受入時の作業ツリーと同じソースを一時領域にコピーし、固定 Protocol `a716dbb4c079` でオフライン検証した。Runner ライブラリ117件、実行入口1件が成功。別プロセスから呼ぶ合成 fixture 2件は個別の収集対象外。作業ツリーで直接実行した際は、テストがリポジトリ配下へ試験データを書き込むパスで権限エラーが出た。隔離した再実行で同じテストは成功した。
- R5 Planning はローカル同意、現行 Session と所有者、固定 Contract の旧版互換 Digest を検証。結果再送は保存済みの提案を返し、現在の登録と承認 Context を再確認する。旧版の合成テスト38件も成功した。インストール済み HTTPS 経路への接続は R7 の統合範囲。
- R5 Specification Intent は別の Request や Contract 所有者を拒否し、古い Map を判断待ちの出力から除外する。会話結果が同じ P6 パーサーで受理されることを含め6件成功した。
- R7 初期解析は通常起動と同じ Heartbeat スケジューラを使う合成テストで、進捗送信中にも Heartbeat が続き、失敗した Draft 送信を同じ内容で再送し、結果の ACK 後に通知状態が確定することを確認した。Session が変わり子孫プロセスの停止を確認できない場合、Journal を `STARTED` に保持し、旧 Session への送信と次の解析を止める。

## Follow-up

- R7 の実サービスに Task・Workflow・会話・Artifact の既存の認可と受入境界を接続し、合成環境で通常起動から検証する。
- R8 の未署名検証結果は [R8 の事前検証](20261124T092033Z-coordinator-rust-r8-unsigned-smoke.md) を参照。実端末、署名、notarization、Keychain、DMG 導入は未実施。
