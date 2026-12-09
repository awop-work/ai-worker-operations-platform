# AWOP-09-21-C3 会話状態の初回送信と再送をレビュー

- Worker: coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T06:13:19Z

## 実行結果

AWOP-09-21-C3の新規結果で、任意状態のキー順が永続化前に失われる。既存再送の生データには、キーの重複で上書きされた値も残り得る。固定Protocolを使ったローカル試験で両方を確認した。レビュー報告は受け入れた。実装は未受入。

## Jevの修正要否とCoordinatorの確認

| 指摘 | Jevの判断 | 参照した根拠とCoordinatorの判断 | 次の確認 |
|---|---|---|---|
| 1. 初回のキー順喪失 | REQUIRED_FIX（0.44）、確認先 REQUIREMENTS（0.83） | `approved_plan.rs` と `journal.rs` の実装に加え、固定Protocolでダイジェストが変わることを再現した。修正必須。 | 旧版との必須互換性を範囲判定に添える |
| 2. Providerの入力形式 | REQUIRED_FIX（0.60）、確認先 IMPLEMENTATION（0.47） | `codex.rs` と `claude.rs` で型変換前の形式を確認した。実装時の根拠に使う。 | 両Providerで採用された入力だけをたどる |
| 3. 承認済み計画の修正案 | UNRESOLVED（0.33）、確認先 IMPLEMENTATION（0.44） | `cli_adapters/mod.rs` は承認後に構造と出力を検証する。修正案の実装結果はまだない。 | 型付き検証と出力ポリシーを保持できるか差分で見る |
| 4. Journalと送信の接続案 | UNRESOLVED（0.39）、確認先 IMPLEMENTATION（0.54） | `conversation/journal.rs` は検証結果から記録を作る。接続案を個別バグに数えない。 | 初回と再送の同じ状態を確認する |
| 5. 重複キーにより上書きされた値 | REQUIRED_FIX（0.92） | `transport/conversation.rs` の生データ再利用に上書き前の合成マーカーが残ることを再現した。修正必須。 | 保存と送信に採用される値のみが残ることを確認する |
| 6. 初回送信の試験不足 | REQUIRED_FIX（0.24）、確認先 VERIFICATION（0.36） | `installed_conversation.rs` の既存試験は保存済み結果から始まる。新規結果の試験が必要。 | 両CLIから初回送信と再読込後の再送を行う |
| 7. ダイジェスト照合 | FOLLOW_UP（0.32）、確認先 VERIFICATION（0.39） | `conversation_legacy_digest.rs` の固定例は成功した。修正後に新規出力と再送を照合する。 | 新しいRunnerの実出力を利用する |
| 8. 権限失効・不正入力 | UNRESOLVED（0.49）、確認先 IMPLEMENTATION（0.33） | `conversation/host.rs` と `installed_conversation.rs` に既存の失効検査がある。拡張後の挙動は未検証。 | 候補を保存・送信しないことを修正差分と試験で確認する |
| 9. 依存版の識別 | NO_FIX（0.51）、確認先 DEPENDENCIES（0.17） | 現行RunnerのProtocolは `37b6880`。過去の記録は現行の修正対象にしない。 | ビルド時に固定版を照合する |

修正要否の判断は指摘5以外が閾値未満だった。確認先の提案は指摘1以外が閾値未満だった。現行ソースと試験から具体的な未検証事項を表に記した。
