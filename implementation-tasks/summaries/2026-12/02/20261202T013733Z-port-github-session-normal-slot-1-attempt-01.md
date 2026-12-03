# port-github-session-normal 実行Summary

- Task: port-github-session-normal
- Worker: slot-1
- Attempt: a6104746-7208-4544-a13c-b3deb060993e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:37:33.973Z

## 実行結果

26d9455のTypeScriptと81a55d6のRustを読み取り専用で照合した。通常の開始・成功・キャンセル・GitHub応答失敗のHTTP遷移は、確認した範囲で一致する。実ブラウザー表示とRustの成功callbackの実行結果は未確認。

## 変更Path

- なし

## 検証

- Git版のソース、既存テスト、移植記録を読み取り専用で照合: 実行プロセス・テスト・外部接続・DB操作は行っていない。既存の移植記録ではRustのidentity検証とcallback入力検証を成功と記録し、OAuth stateのDB試験はignore・成功と記録している。

## Findings

- 報告（未検証）: 通常起動の接続: 旧版は src/app/api/auth/github/start/route.ts:37 と callback/route.ts:66 が src/instrumentation.ts:304 の依存を取得し、src/auth/server-production-runtime.ts:490,527 がGitHub providerを構成する。Rustは crates/awop-control-plane/src/main.rs:252 が設定済みstateを構成し、src/http.rs:189 と src/oauth.rs:203 が同じGETルートを登録する。Rust callbackにはbrowser鍵とclient secretの構成が必要で、startだけの構成ではcallbackは401になる。
- 報告（未検証）: 操作別比較（ソース照合）: 開始は旧 src/app/api/auth/github/start/route.ts:37、Rust src/oauth.rs:209。両者はstateとbindingを発行し、client_id・redirect_uri・state付きのGitHub認可URLへ302を返す。transaction CookieはPath=/、HttpOnly、SameSite=Lax、HTTPS時Secure。既存アプリケーションSession Cookieは変更しない。
- 報告（未検証）: 成功callbackは旧 src/app/api/auth/github/callback/route.ts:82,101、Rust src/oauth.rs:243 と src/oauth_login.rs:60,116。両者はstateを消費後、codeを交換してGitHub identityを取得し、ユーザーを登録・更新、新しいACTIVE sessionを発行する。応答は303 Location: /projects、session CookieとCSRF Cookieの2個。既存sessionを入力として復帰・取消する処理はなく、新Cookieがブラウザー上の同名Cookieを置き換える。既存のDB session自体はこの経路では取消されない（旧 src/auth/application-session.ts:120、Rust src/oauth_login.rs:143）。
- 報告（未検証）: キャンセルは有効なstateとbindingでerrorを受けた場合、旧 callback/route.ts:82,92、Rust src/oauth.rs:243,250 ともstateを消費して401 {"error":"AUTH_GITHUB_OAUTH_FAILED"}を返し、GitHubへの交換、新session、Set-Cookie、戻り先を出さない。既存Cookieとsessionはこの応答で変更されず、自動的な復帰遷移はない。
- 報告（未検証）: GitHubのtokenまたはuser応答の通信失敗、非200、JSONまたは必要値の不正は、旧 src/auth/github-oauth.ts:203,230 と callback/route.ts:122、Rust src/oauth_login.rs:78,221 と src/oauth.rs:49 で401の同じ固定JSONになる。stateは先に消費され、新Cookieは発行されない。Rustはさらに応答本文1 MiB上限、15秒timeout、redirect拒否を明示するため、これらの条件では結果が異なり得る。
- 報告（未検証）: 保存順序には差がある。旧 callback/route.ts:101 はidentity更新とsession発行を別々に呼ぶ一方、Rust src/oauth_login.rs:134 は両者を同じtransactionで確定する。通常成功時の結果は対応するが、後段の保存失敗時のユーザー更新の残存は同一と断定できない。
- 報告（未検証）: 既存テストの根拠: 旧 tests/integration/github-oauth.test.ts:247,353,446,475 は注入依存を使い、開始、成功時の戻り先・Cookie、キャンセル、依存失敗を検査する。旧 tests/unit/github-oauth.test.ts:47,97 はproviderの成功・失敗を検査する。Rust tests/oauth_http.rs:18,53 は開始とstate保存を検査し、隔離PostgreSQLを要するignore試験である。移植記録 docs/migrations/rust/2026-11-30-parity/native-test-registration.tsv:6,119 はその試験とRust単体検証の結果を記録している。
- 報告（未検証）: 未確認: 実ブラウザーが401 JSONをどう見せるか、GitHub上の表示、実サービスへの接続、Rust成功callbackの実行結果、既存sessionを保持したブラウザーでの往復、および障害時の実DB副作用。HTTP応答からの推定と実画面・実行結果は区別する。

## Follow-up

- なし
