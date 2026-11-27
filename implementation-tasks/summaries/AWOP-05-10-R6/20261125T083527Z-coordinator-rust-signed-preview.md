# AWOP-05-10-R6 Rust Runner の署名付き検証用 DMG

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:35:27Z

## 実行結果

最新の Rust Runtime と Swift VM Host を収録した、Apple Silicon 向け 0.1.32 のローカル検証用 DMG を作成した。前回の App 内の署名とプロビジョニングプロファイルに一致する既存の Developer ID Application を使用した。旧版と同じ App ID と Keychain グループを照合した。Apple 公証とタイムスタンプの送信は実施していない。

Rust の署名処理で、VM 専用ヘルパーに仮想化権限を付与し、その権限が署名に含まれない場合に検証を失敗させるよう修正した。通常の配布とインストールが使う公証要件を変更していない。

## 変更Path

- `crates/awop-runner-release/src/sign.rs`
- 同梱 Swift Host の取消し結果の修正は AWOP-05-11-C6-R10 の記録を参照

## 検証

- 署名ロジックの回帰テストは正しい仮想化権限を含む場合に成功し、権限不一致の場合に拒否した。
- 検証用 DMG と署名済み App の署名、読み取り専用マウント、同梱物、ハッシュ、プロフィール、VM ヘルパーの権限、Node 起動を確認した。マニフェストは `signed: true`、`notarized: false`。
- 署名済み App を一時 LaunchAgent と合成 HOME で休止起動した。正しい PID の Readiness、二重起動拒否、登録と Journal の保持、独立した LaunchAgent の解除とソケット解放を確認した。

## Findings

- 実登録を使う更新と切り戻し、正式配布物の導入は未受入。

同じ Developer ID で署名された App 内の VM ヘルパーでも、ネットワークなしの実 Guest で合成 Task が正常終了し、終了コード0、ゲスト・Worktree 共有・制御状態の解放を確認した。
