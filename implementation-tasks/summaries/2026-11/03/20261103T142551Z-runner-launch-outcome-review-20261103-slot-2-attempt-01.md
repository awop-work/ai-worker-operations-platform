# runner-launch-outcome-review-20261103 実行Summary

- Task: runner-launch-outcome-review-20261103
- Worker: slot-2
- Attempt: d54ca901-24a8-4a4c-97de-0b876ee3b4c4
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T14:25:51.818Z

## 実行結果

指定範囲の現行差分を移行前の Git HEAD、要件、関連テストと照合した。通知喪失時の安全性に既存の問題が残り、ロールバックテストには検証上の不足がある。テストと実サービス操作は実行していない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/installation/launch-agent.ts src/installation/launch-agent-plist.ts: 両ファイルとも契約に指定されたハッシュと一致。
- git diff -- src/installation/launch-agent.ts src/installation/launch-agent-plist.ts tests/unit/awop-05-04-launchagent.test.ts: 未コミット差分を移行前の Git HEAD と比較。対象3ファイルはいずれも変更済み。

## Findings

- 報告（未検証）: [P1・既存問題] bootstrap の結果が不明でも plist を直ちに戻すか削除する。src/installation/launch-agent.ts:148-175 の実コマンドはタイムアウトや起動失敗などを exitCode: null にし、同:821-833 と同:978-982 はこれを失敗としてロールバックする。launchd が bootstrap を受理した後に応答だけ失われた場合、サービスが動作中でも初回登録の plist は削除され、呼び出し側には失敗と返る。これは通知喪失後に実状態を確認する境界と、更新失敗時の安全停止要件に抵触する可能性がある。移行前にも同じ挙動があり、新規回帰ではない。提案: 不明結果を確定的な非ゼロ終了と分け、launchd の実状態を照合してから復旧方針を決める。
- 報告（未検証）: [テスト不足] tests/unit/awop-05-04-launchagent.test.ts:377-418 の2つのロールバックテストは、同じ設定で再登録するため、書き換え前後の plist が同一になる。復元処理が省略されても内容比較が通り得る。異なるが受理される旧 plist の復元、初回登録時の削除、復元自体の失敗、および bootstrap の結果不明時の状態確認を区別して検証する必要がある。
- 報告（未検証）: [残存する expected-failure wrapper] src/installation/launch-agent.ts:269-270 の fail は固定メッセージの Error を生成して throw する共通 factory として残る。src/installation/launch-agent-plist.ts:502-505、546-552 にも outcome を公開境界の Error に変換する throw がある。これらは公開境界であり、提示された Summary の方針と一致する。新しいカスタム Error class や想定失敗を内部で throw して catch する wrapper は対象実装中に確認できなかった。tests/unit/awop-05-04-launchagent.test.ts:345、410、461 の new Error は外部依存の例外を模擬するテスト用である。

## Follow-up

- 集約後に対象ユニットテストと型検査を実行する。実行結果は今回未確認。
- bootstrap の応答喪失後の照合方法と、既存 plist の復元・初回登録の削除を扱うテストを検討する。
