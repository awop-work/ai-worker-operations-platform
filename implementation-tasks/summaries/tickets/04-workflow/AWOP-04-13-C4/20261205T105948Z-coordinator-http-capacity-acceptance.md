# AWOP-04-13-C4 認証付きHTTPのキュー競合

- Worker: coordinator
- Attempt: 改訂10の実行・受入確認
- Outcome: accepted
- Execution Repository: control-plane
- Updated At: 2026-12-05T10:59:48Z

## 実行結果

Runnerが認証付きHTTPで初期Plan結果を返す経路で、先行処理と最後のキュー枠を争う2ケースを同じPostgreSQL環境で確認した。Workerが追加した試験と行数の検証を確認し、実行結果を受け入れた。[Worker報告](20261205T105905Z-slot-1-attempt-09.md)

## 検証

- 試験専用DBに既存のRustコマンドで80件のマイグレーションを適用し、既存の認証付きHTTP試験1件が成功した。
- `authenticated_initial_plan_last_slot_wait` が実行され、1件成功。両ケースで実際にロック待ちに入ったことを確認した。先行処理が確定したときは容量不足で、後続のPlan、Task、影響、競合判定、キュー、結果は保存されなかった。先行処理を取り消すと後続のPlanと関連行は1組保存され、同一結果の再送では行数が増えなかった。
- 認証用の合成値とリポジトリ識別子の重複、コマンドの保存ダイジェストの形式を直し、同じ専用DBで再実行した。成功後に、今回作成した専用DB、試験用ロール、一時接続ファイルを片付けた。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## Follow-up

配布版での実行は未確認。
