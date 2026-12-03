# port-cp-expired-notify 実行Summary

- Task: port-cp-expired-notify
- Worker: slot-1
- Attempt: f80c4688-ea29-4c3e-a91a-c736edcc6dfc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:21:14.688Z

## 実行結果

通常の POST /api/runner/v1/remote-cancel/results で、認証済みの Runner が同一クレームの期限後に結果を送る場合の判定は次のとおりです。

| 版 | 過去に受理済みの完全な重複 | 未受理の新規結果 |
|---|---|---|
| 旧 26d9455 | 409 REMOTE_CANCEL_RESULT_STALE | 409 REMOTE_CANCEL_RESULT_STALE |
| 配布 81a55d6 | 409 REMOTE_CANCEL_RESULT_STALE | 409 REMOTE_CANCEL_RESULT_STALE |

いずれも保存処理の期限判定が重複判定より先です。判定は、結果が構文上有効で認証が通り、保存処理まで到達し、受信時刻が保存されたクレーム期限を厳密に超えている条件でのものです。期限と受信時刻が等しい場合は、この期限条件だけでは拒否されません。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455 81a55d6: 指定コミットの HTTP route、保存処理、本番配線、および関連する既存試験を静的に照合。テストは実行していません。

## Findings

- 報告（未検証）: 旧版は src/app/api/runner/v1/remote-cancel/results/route.ts:21 から transport の acceptResult を経由し、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138 で接続された実保存 repository に到達する。src/control-server/persistence/remote-cancel-handoff-repository.ts:642-661 は resultId の有無にかかわらず期限を先に検査し、route は stale を 409 に変換する。
- 報告（未検証）: 旧単独シーケンサーの src/control-server/workflow/finalizer/remote-cancel-close-delete-state.ts:372 の DUPLICATE 判定は、HTTP 本番経路の期限検査を代替しない。
- 報告（未検証）: 配布版は crates/awop-control-plane/src/runner_session.rs:221-222 から runner_remote_cancel_result.rs:279-310 に入り、同ファイル:148-155 の保存行取得が claim_expires_at >= 現在時刻を要求する。期限切れは重複確認に達する前に stale となり、同ファイル:45-50 で 409 に変換される。
- 報告（未検証）: 旧 tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:311-351 と配布版 crates/awop-control-plane/tests/browser_auth_http.rs:5808-5865 は、有効なクレームでの重複 204 を確認する。配布版試験は期限切れ後に再クレームした旧 attempt の 409 も確認するが、両版とも上記の期限後の受理済み重複と新規結果をそれぞれ直接検証する試験としては確認できなかった。表は保存処理の条件からの判定である。

## Follow-up

- なし
