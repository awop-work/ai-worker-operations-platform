# parity-http-browser-auth 実行Summary

- Task: parity-http-browser-auth
- Worker: slot-1
- Attempt: 7b44c6a6-729d-4719-9d75-b8b78abbc648
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:53:13.733Z

## 実行結果

81a55d6 の指定された9操作を、TS route・owner と Rust handler の静的コードで比較した。以下の行は成功時の効果と、確認した差異または比較上の限定を示す。

## 変更Path

- なし

## 検証

- git cat-file -t 81a55d6; git show 81a55d6:<対象ファイル>: 対象 commit の静的コードを確認。実行中の HEAD は別 commit のため、対象コードは git show で読んだ。プローブ、テスト、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: startGithubAuth — TS は OAuth state を発行し binding cookie と GitHub への 302 を返す。Rust も oauth_states に PENDING state を保存し同じ出力を返す。両者とも失敗時は 401。state 発行の全入力は比較対象外。根拠: src/app/api/auth/github/start/route.ts:37、src/auth/github-oauth.ts:169、crates/awop-control-plane/src/oauth.rs:95、:209。
- 報告（未検証）: completeGithubAuth — 両者は state を消費し、GitHub identity を users に upsert、application_sessions を発行して session・CSRF cookie と /projects への 303 を返す。Rust は消費時の restore generation を session 発行時に再確認し、変わっていれば 401 とする。根拠: src/app/api/auth/github/callback/route.ts:82、src/auth/github-identity.ts:13、src/auth/application-session.ts:120、crates/awop-control-plane/src/oauth.rs:237、crates/awop-control-plane/src/oauth_login.rs:116。
- 報告（未検証）: getHttpHealth — TS は APP_BASE_URL を検証し protocol の health report を返し、Rust は origin が有効なら schemaVersion 1・service control-server・status ok を返す。両者は admission held 時にヘッダーを付ける。protocol 実装は指定 read scope 外のため report 本文の完全一致は未確認。根拠: src/app/api/health/route.ts:6、src/control-server/health.ts:19、crates/awop-control-plane/src/http.rs:63。
- 報告（未検証）: removeRunnerRegistration — 両者は所有 Runner とその credential・session・binding を失効し 204 を返し、対象外なら 404。Rust は mutation の transaction 内で application session を再確認し、期限切れなら 401 を返すが、TS owner は route での認証後に同じ再確認をしない。根拠: src/app/api/auth/me/runners/[runnerId]/route-implementation.ts:19、src/control-server/runner-transport/runner-registration-removal.ts:23、:101、crates/awop-control-plane/src/browser.rs:653、crates/awop-control-plane/src/runner_revocation.rs:112。
- 報告（未検証）: getCurrentUser — 両者は application session と users を読み、userId・解決済み displayName を no-store の 200 で返す。未認証は 401、読み取り等の失敗は 503。名前の全入力に対する同一性は未確認。根拠: src/app/api/auth/me/route-implementation.ts:81、src/auth/application-session.ts:163、crates/awop-control-plane/src/browser.rs:333、:352。
- 報告（未検証）: getRunnerAvailability — 両者は所有 Runner、現世代の接続・heartbeat、credential、cleanup を読み、runnerId・status・intent・version・reason を投影する。接続なしは OFFLINE、存在しないか所有者が異なれば 404。cleanup 投影の全分岐の同一性は未確認。根拠: src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts:21、src/control-server/runner-transport/runner-availability.ts:64、:175、crates/awop-control-plane/src/browser_availability.rs:15、:46。
- 報告（未検証）: changeRunnerAvailability — 両者は version と setup 完了を確認し、PAUSE／RESUME で runners の intent・status・version を更新して投影を返す。不一致や未設定の RESUME は 409。Rust は更新 transaction 内で session を再確認し、その時点で期限切れなら 404 を返す一方、TS owner は再確認しない。根拠: src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts:27、src/control-server/runner-transport/runner-availability.ts:194、crates/awop-control-plane/src/browser.rs:533、:575。
- 報告（未検証）: logout — 両者は CSRF 検証後、有効な application session を revoke し、session・CSRF cookie を消して 204 を返す。session がなくても成功し、store 失敗は 503。競合時の全結果は未比較。根拠: src/app/api/auth/logout/route.ts:23、src/auth/application-session.ts:309、crates/awop-control-plane/src/browser.rs:377。
- 報告（未検証）: recordSessionActivity — 両者は CSRF と session を確認し、application session の idle expiry を更新して更新済み cookie と no-store の 204 を返す。認証できない場合は 401、保存失敗は 503。期限境界や競合の全条件は未比較。根拠: src/app/api/auth/session/activity/route-implementation.ts:15、src/auth/application-session.ts:203、crates/awop-control-plane/src/browser.rs:409、crates/awop-control-plane/src/auth_store.rs。

## Follow-up

- なし
