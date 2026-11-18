# runner-conversation-error-review-20261102 実行Summary

- Task: runner-conversation-error-review-20261102
- Worker: slot-1
- Attempt: 3a8dad49-6f0d-4e37-9a13-ea44ef9c57ad
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T08:10:48.866Z

## 実行結果

読み取り専用で Error factory、その呼び出し元、識別・失敗変換、関連要件と既存テストを確認した。直接 Error を生成する変更では、code・name・固定メッセージと公開 export を維持する必要がある。

## 変更Path

- なし

## 検証

- rg および sed による指定範囲の静的調査: 完了。実装、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: factory の本番呼び出し元は src/runtime/runner-conversation.ts と src/runtime/runner-conversation-production-host.ts のみ。前者は入力不正、Journal 障害、配送失敗、古い Session に使用し、後者は Host 構成不正に使用する。src/runtime/main.ts:383 は factory、判定関数、コード一覧、型を再 export するため、外部利用者の互換性はリポジトリ内検索だけでは確定できない。
- 報告（未検証）: 観測: src/runtime/runner-conversation.ts:79 の Error は固定 message、name='RunnerConversationError'、code を持つ。isRunnerConversationError は Error インスタンスと既知 code を検査し、name は検査しない。Journal の catch は既知 Error を再送出し、その他を JOURNAL_UNAVAILABLE に変換する（同ファイル:402、:429）。配送応答の検証も同様に TRANSPORT_FAILED へ変換する（:1320）。
- 報告（未検証）: 観測: code による本番の分岐は src/runtime/runner-conversation.ts:605 の STALE_SESSION 判定で、RUNNER_SESSION_STALE と RUNNER_UNAVAILABLE を区別する。sendResult は送信前後の Session と応答 identity を検証し、receiveCommandAndSend と startFromCli はその失敗を安全停止へ変換する（:1293、:1346、:1421）。テストも STALE_SESSION と JOURNAL_UNAVAILABLE の code を直接確認する。RUNNER_UNAVAILABLE と SECRET_CANDIDATE は公開コード一覧にあるが、指定範囲で factory に渡す本番呼び出しは見つからなかった。
- 報告（未検証）: 観測: 実行経路の本番利用者は、production host の transport handler、src/runtime/main.ts:795 の lifecycle handler、src/runtime/cli.ts:170 の CLI operation、および src/runtime/remote-cancel-production-host.ts:1143 の Host 構成である。src/runtime/runner-cli-chat.ts は Host transport を直接使い、別種の HTTP Error code を扱う。型のみの利用も src/runtime/specification-intent-conversation.ts、cli-adapters、transport に存在する。
- 報告（未検証）: 提案: 公開 factory を残したまま内部呼び出しを直接 Error に変更する場合、各 Error の既存 message、name、code と Error インスタンス性を保つ。特に STALE_SESSION の code を削ると配送後の安全停止理由が変わる。公開 factory・判定関数・コード一覧の削除や意味変更は外部利用者に影響し得るため、互換性の根拠なしに提案できない。
- 報告（未検証）: 保持すべき安全性: 入力・出力の Secret 検査失敗時は送信せず、内部例外やローカルパスを固定メッセージから漏らさない。既存の再送では予約済み未完了操作を再実行せず、完了結果を再検査して重複として返す。異なる内容の同一 idempotency key は拒否する。Session と restore generation が変わった結果は古い Session として停止し、Journal 読み書き失敗は安全停止する。根拠は src/runtime/runner-conversation.ts:890、:945、:970、:1045、:1160、:1216、requirements/09-interface-and-artifacts.md:224、requirements/12-acceptance-scenarios.md:310。
- 報告（未検証）: 最小限の局所検証案: tests/unit/awop-09-21-c3-runner-conversation.test.ts の既存テストで Journal 障害・未完了予約・重複・Secret 再検査・Session 交換と配送後 stale を実行し、tests/unit/awop-09-21-c3-runner-conversation-host.test.ts で永続 Journal 必須と再接続を確認する。変更箇所に応じ、直接生成した Error の message・name・code と公開判定関数の互換性、配送失敗と stale の安全停止理由を補う。型検査も必要。Integration の存在だけを実行済みと扱わない。

## Follow-up

- なし
