# r6-current-session-safety-review-20261117 実行Summary

- Task: r6-current-session-safety-review-20261117
- Worker: slot-1
- Attempt: 7b42fa7e-0e83-4d9c-b683-76a6cd241ee5
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T15:37:07.819Z

## 実行結果

現行の Session fencing と Journal replay をレビューした。保存済み binding rejection の通知消失後に再送できない回帰と、期限切れ Result の再送が後続 claim を妨げる既存の fail-closed な制約を確認した。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、正式 Ticket、および対象ファイルの git diff の読み取り: 実施。テスト、サービス、データベース、外部接続は実行していない。

## Findings

- 報告（未検証）: [回帰] 新規 operation の repository binding 解決に失敗すると、Finalizer は REJECTED / REPOSITORY_BINDING_UNAVAILABLE を保存する。しかし通知応答が失われた後、binding が引き続き利用不能なら replay は直ちに null を返し、復旧した場合も Remote の再観測結果は保存済み binding rejection と一致しないため null になる。保存済み Result は NOT_NOTIFIED のまま再送できない。これは不変の Result を守りつつ、binding failure 自体を保存する現行変更が生む回帰である。根拠: src/cancel/remote-cancel-finalizer.ts:557、:565、:572、:579、:585。既存テスト tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:321 は初回保存と明示的な mark のみを検証し、通知消失後の replay を検証していない。提案: 保存済み rejection の送信可否を binding 解決結果と分けて検討し、不変 Result と Session fencing を維持する回帰テストを追加する。
- 報告（未検証）: [既存の制約] 保存済み Result の送信が claim 期限を越えると、Control Plane は Result が既に記録済みでも期限確認を先に行い stale を返す。Runner はこの応答を例外とし、次の周回でも pending Result の送信を claim より先に試みるため、同じ stale Result が後続 claim を妨げ得る。新しい dispatch attempt に保存済み Result を付け替えることも、Result identity の不変性と旧 attempt 拒否に反するため、単純な再実行を推奨しない。根拠: src/runtime/remote-cancel-loop.ts:144、:208、:220、:227、src/cancel/remote-cancel-http.ts:211、:617、control-plane の src/control-server/persistence/remote-cancel-handoff-repository.ts:642、:650、spec の implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md:85。これは現行差分で新たに発生したと断定できない fail-closed な復旧制約であり、新規 recovery 契約の設計は本レビューの対象外。
- 報告（未検証）: [Session と ACK] loop は共有 Session の ID、Runner、generation、schema と abort を確認し、claim 応答後および Finalizer の Journal・binding・process 境界で現在性を再確認する。開始済み process は停止せず、完了後の出力を破棄し、後続 process と Result 保存を抑止する。送信開始済み Result または confirmation の成功 ACK は、Session がその間に無効化されても通知済みとして記録する。これは送信前の stale Session 防止と、受理済み ACK の記録を分けた動作であり、確認した範囲でそれ自体を不具合とは判定しない。根拠: src/runtime/remote-cancel-loop.ts:130、:144、:192、:220、src/cancel/remote-cancel-http.ts:603、:616、src/cancel/remote-cancel-finalizer.ts:383、:544、:584。Host は Task transport の currentSession を供給する（src/runtime/remote-cancel-production-host.ts:1972）。
- 報告（未検証）: [検証上の不足] 通知消失テスト tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:350 は fake HTTP port が再接続後も同じ Result を受理する。TTL テストの同ファイル:206 は Result 保存前に fresh claim を取得するケースであり、保存済み Result の期限切れ、既に受理された Result の ACK 消失後の期限切れ、または stale 応答による後続 claim 停止を検証しない。Session 変更中の成功 ACK テスト同ファイル:968、:1004 も fake port を使用する。実 HTTP adapter のテスト tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:986 は送信済み成功応答を確認するが、実 Server の認可・永続化との競合は確認しない。依頼に記載された実 DB cross-adapter テストの既実行は前提情報として扱い、その実行結果や対象ケースは今回独立に確認していない。Hosted CI とユーザー向け動作も未検証。

## Follow-up

- なし
